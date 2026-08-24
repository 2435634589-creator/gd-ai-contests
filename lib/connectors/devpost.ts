import http from "node:http";
import https from "node:https";
import tls from "node:tls";
import { URL } from "node:url";
import { connect as netConnect } from "node:net";
import type { RawContest } from "../crawl";

// 真实数据源连接器 #2：Devpost（devpost.com）
// 全球黑客松平台，官方免鉴权 JSON API，结构化字段齐全。
// 收录范围：**线上/虚拟/远程** 且 AI 相关主题（海外纯线下不收，符合"全国+全球线上"策略）。
// 补充 competeHub 之外的第二家平台 → 交叉聚合，避免成为单一平台镜像。
//
// 注意：Devpost 边缘节点对部分直连 IP 返回 202 空响应（反爬挑战），但走代理的出口 IP 正常返回。
// 因此本连接器**代理感知**：有 HTTPS_PROXY/HTTP_PROXY 环境变量时走 CONNECT 隧道，否则直连。
// 生产（云服务器/cron）通常直连即通；本机沙箱直连被拦时配代理即可。

const API = "https://devpost.com/api/hackathons";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

const ONLINE_RE = /online|virtual|remote/i;

// Devpost 自带 theme 标签，命中即算 AI 相关
const AI_THEME_RE =
  /machine learning|artificial intelligence|computer vision|\bnlp\b|\bllm\b|deep learning|chatbot|generative|data science|data analysis|\bml\b|robotics|agent|large language|ai\/ml|\bai\b/i;
// 标题/主办方兜底关键词（仅当无主题标签时用；短词用词边界避免误收）
const AI_NAME_RE =
  /\bai\b|机器学习|人工智能|大模型|vibe|\bllm\b|robot|agent|数据分析|计算机视觉|自然语言|\bagentic\b/i;

const MONTHS: Record<string, string> = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

const MAX_STATUSES = ["upcoming", "open"] as const;
const PER_PAGE = 50;
const MAX_PAGES = 3; // open 57 / upcoming 109 → 各 2~3 页
const RATE_MS = 300;

// "Aug 29 - Sep 01, 2026" / "Dec 11 - 15, 2026" → { start, end } ISO
function parseDateRange(s: string): { start: string; end: string } {
  if (!s) return { start: "", end: "" };
  const m = s.match(
    /([A-Za-z]{3,9})\s+(\d{1,2})\s*-\s*(?:([A-Za-z]{3,9})\s+)?(\d{1,2}),\s*(\d{4})/
  );
  if (!m) return { start: "", end: "" };
  const [, m1, d1, m3, d2, y] = m;
  const sm = m1.toLowerCase().slice(0, 3);
  const em = m3 ? m3.toLowerCase().slice(0, 3) : sm;
  const iso = (mm: string, dd: string) => `${y}-${MONTHS[mm] || "01"}-${String(+dd).padStart(2, "0")}`;
  return { start: iso(sm, d1), end: iso(em, d2) };
}

function stripTags(s: string): string {
  return (s || "").replace(/<[^>]+>/g, "").trim();
}

// —— 代理感知的 HTTPS 请求（零依赖）：有环境代理走 CONNECT 隧道，否则直连 ——
function getProxyUrl(): string | null {
  for (const k of ["HTTPS_PROXY", "https_proxy", "HTTP_PROXY", "http_proxy", "ALL_PROXY", "all_proxy"]) {
    const v = process.env[k];
    if (v && /^(https?:\/\/)?[^\/]+$/.test(v)) return v;
  }
  return null;
}

async function fetchJson(urlStr: string): Promise<{ ok: boolean; json: any }> {
  const url = new URL(urlStr);
  const proxy = getProxyUrl();

  // 无代理：直接用全局 fetch（undici，默认走直连）
  if (!proxy) {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
    });
    return { ok: r.ok, json: await r.json().catch(() => null) };
  }

  // 有代理：CONNECT 隧道 → TLS → GET
  return new Promise((resolve, reject) => {
    const ph = new URL(/^https?:/.test(proxy) ? proxy : "http://" + proxy);
    const connectReq = http.request({
      host: ph.hostname,
      port: ph.port ? +ph.port : 7890,
      method: "CONNECT",
      path: `${url.hostname}:443`,
      headers: { Host: `${url.hostname}:443`, "User-Agent": UA },
    });

    connectReq.on("connect", (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        reject(new Error(`proxy CONNECT failed: ${res.statusCode}`));
        return;
      }
      // 在隧道 socket 上包 TLS（SNI 按目标主机名）；https.request 支持 createConnection 覆盖连接
      const tlsSock = tls.connect({ socket, servername: url.hostname });
      const req = https.request(
        {
          host: url.hostname,
          path: url.pathname + url.search,
          method: "GET",
          headers: { "User-Agent": UA, Accept: "application/json" },
          createConnection: () => tlsSock,
        } as https.RequestOptions
      );
      let body = "";
      req.on("response", (res2) => {
        res2.setEncoding("utf8");
        res2.on("data", (c) => (body += c));
        res2.on("end", () => {
          let json: any = null;
          try { json = JSON.parse(body); } catch { /* ignore */ }
          resolve({ ok: res2.statusCode === 200, json });
        });
      });
      req.on("error", (e) => reject(e));
      req.end();
    });
    connectReq.on("error", (e) => reject(e));
    connectReq.end();
  });
}

async function fetchHackathons(): Promise<any[]> {
  const seen = new Set<number>();
  const out: any[] = [];
  for (const st of MAX_STATUSES) {
    for (let page = 1; page <= MAX_PAGES; page++) {
      try {
        const url = `${API}?status[]=${st}&per_page=${PER_PAGE}&page=${page}`;
        const { ok, json } = await fetchJson(url);
        if (!ok) {
          console.warn(`[devpost] page ${st}/${page} http!=200`);
          break;
        }
        const list: any[] = (json && json.hackathons) || [];
        if (!list.length) break;
        for (const h of list) {
          if (h.id && !seen.has(h.id)) {
            seen.add(h.id);
            out.push(h);
          }
        }
        if (list.length < PER_PAGE) break;
      } catch (e) {
        console.warn(`[devpost] page ${st}/${page} failed:`, (e as Error).message);
        break;
      }
      await new Promise((r) => setTimeout(r, RATE_MS));
    }
  }
  return out;
}

export async function devpostConnector(): Promise<RawContest[]> {
  const all = await fetchHackathons();
  const out: RawContest[] = [];

  for (const h of all) {
    try {
      const loc = String((h.displayed_location && h.displayed_location.location) || "");
      const isOnline = ONLINE_RE.test(loc);
      if (!isOnline) continue; // 海外纯线下不收

      const themes: { name: string }[] = h.themes || [];
      const themeText = themes.map((t) => t.name).join(" ");
      const org = String(h.organization_name || "");
      const blob = `${h.title} ${themeText} ${org}`.toLowerCase();
      // AI 相关过滤：有主题标签 → 必须有 AI 主题；无主题标签 → 用名称/主办方兜底
      const hasAiTheme = AI_THEME_RE.test(themeText);
      if (themes.length > 0 && !hasAiTheme) continue;
      if (themes.length === 0 && !AI_NAME_RE.test(blob)) continue;

      const { start, end } = parseDateRange(h.submission_period_dates || "");
      // Devpost 无显式"报名截止"；提交 = 参与，用提交截止(end)当报名截止
      const deadline = end || start || "";

      const tags = themes.map((t) => t.name).slice(0, 6);
      const prize = stripTags(h.prize_amount || "");

      out.push({
        id: "dp_" + h.id,
        name: String(h.title || "").trim(),
        organizer: org,
        sourceUrl: String(h.url || ""),
        sourceSite: "Devpost(全球黑客松)",
        registerDeadline: deadline,
        eventStart: start,
        eventEnd: end,
        province: "",
        city: "线上",
        venue: "",
        online: true,
        category: "黑客松",
        tags,
        isVibeCoding: /vibe|自然语言|ai\s*编程|ai编程|大模型编程|agentic/.test(blob),
        level: "",
        requirements: "",
        awards: prize,
        description: [
          org ? `由 ${org} 主办的线上黑客松。` : "线上黑客松。",
          themeText ? `主题：${themeText}。` : "",
        ].join(""),
        cover: "🌐",
      });
    } catch (e) {
      console.warn("[devpost] map failed:", (e as Error).message);
    }
  }

  console.log(`[devpost] collected ${out.length} online+AI hackathons from ${all.length} candidates`);
  return out;
}
