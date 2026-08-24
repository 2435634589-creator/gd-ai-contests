import type { RawContest } from "../crawl";

// 真实数据源连接器 #3：阿里云天池（tianchi.aliyun.com）
// 国内最大 AI 竞赛平台。SPA 壳，但内部接口公开免鉴权：
//   GET /v3/proxy/competition/api/race/page?visualTab=&raceName=&pageNum=1&isActive=1&pageSize=100
// isActive=1 返回「当前进行/报名中」的竞赛（实测 35 条），全部线上可参加 + 全国/全球。
// 字段齐全：name/dates/signup/bonus/teamCount/introduction/tagsList/coverUrl。
// 过滤掉「学习赛/新人实战/教学系列/Baseline/打榜赛」这类非正式比赛。

const API = "https://tianchi.aliyun.com/v3/proxy/competition/api/race/page";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/147.0.0.0 Safari/537.36";
const PAGE_SIZE = 100;

// 非正式/占位比赛：不收录
const SKIP_RE =
  /学习赛|新人实战|教学系列|入门系列|挑战Baseline|打榜赛|【打榜赛】|演练赛|练习赛|Demo展示/i;

const VIBE_RE =
  /vibe|自然语言|ai\s*编程|ai编程|大模型编程|agent|智能体|低代码|提示词/i;

function d10(s: string): string {
  return s ? s.slice(0, 10) : "";
}

// 天池"系列赛"（isSeries=1）的顶级 raceEndTime 常是远期（如 2027-07-31），
// 但实际看子赛道 trackList 是否还在进行。若所有子赛道都已结束 → 该系列视为已结束。
function seriesIsActive(it: any): boolean {
  const tracks: any[] = Array.isArray(it.trackList) ? it.trackList : [];
  if (tracks.length === 0) return true; // 无子赛道信息时按顶级字段判断
  const now = Date.now();
  return tracks.some((t: any) => {
    const end = t.raceEndTime ? new Date(t.raceEndTime).getTime() : 0;
    return end >= now;
  });
}

function fmtBonus(n: number): string {
  if (!n || n <= 0) return "";
  if (n >= 10000) {
    // 万为单位更易读：100000 -> ¥10万；带小数保留（2.6万）
    const w = n / 10000;
    const ws = w >= 100 ? String(Math.round(w)) : String(w).replace(/\.0+$/, "");
    return `¥${ws}万`;
  }
  return `¥${n}`;
}

export async function tianchiConnector(): Promise<RawContest[]> {
  const out: RawContest[] = [];
  try {
    const qs = new URLSearchParams({
      visualTab: "",
      raceName: "",
      pageNum: "1",
      isActive: "1", // 只取进行中/报名中
      pageSize: String(PAGE_SIZE),
    }).toString();
    const r = await fetch(`${API}?${qs}`, {
      headers: { "User-Agent": UA, Accept: "application/json", Referer: "https://tianchi.aliyun.com/competition/competitionList" },
    });
    if (!r.ok) {
      console.warn(`[tianchi] http ${r.status}`);
      return out;
    }
    const j = await r.json();
    const list: any[] = (j && j.data && j.data.list) || [];
    // 按「同一 sourceUrl」去重（天池一个大赛有时有多个 raceId 指向同一入口，
    // 如欧莱雅 tc_38 与 tc_532495 同指 entrance/532495）。保留数据更全的那条：
    // 优先有报名截止，其次队伍数多，其次 raceId 更大（更可能是规范 id）。
    const byUrl = new Map<string, any>();
    for (const raw of list) {
      const nm = String(raw.name || "").trim();
      if (!nm) continue;
      if (SKIP_RE.test(nm)) continue;
      const url = String(raw.referUrl || `https://tianchi.aliyun.com/competition/entrance/${raw.raceId}`);
      if (!url) continue;
      const prev = byUrl.get(url);
      if (prev) {
        const score = (x: any) =>
          (x.signupEndTime ? 2 : 0) + (x.teamCount ? 1 : 0) + (Number(x.raceId) > 300000 ? 1 : 0);
        if (score(raw) > score(prev)) byUrl.set(url, raw);
        continue;
      }
      byUrl.set(url, raw);
    }

    for (const it of byUrl.values()) {
      // 系列赛：所有子赛道都已结束 → 不收录（避免"已结束但显示进行中"）
      if (Number(it.isSeries) === 1 && !seriesIsActive(it)) continue;

      const name = String(it.name || "").trim();
      const tags = (it.tagsList || []).map((t: any) => String(t.tagNameCn || t.tagName || "").trim()).filter(Boolean);
      const isHackathon = /黑客松|hackathon|hack/i.test(name);
      const blob = (name + " " + tags.join(" ") + " " + (it.introduction || "")).toLowerCase();

      out.push({
        id: "tc_" + it.raceId,
        name,
        organizer: "", // 列表接口无组织方；入口页有但暂不逐条抓
        sourceUrl: String(it.referUrl || `https://tianchi.aliyun.com/competition/entrance/${it.raceId}`),
        sourceSite: "阿里云天池",
        registerDeadline: d10(it.signupEndTime),
        eventStart: d10(it.raceStartTime),
        eventEnd: d10(it.raceEndTime),
        province: "",
        city: "线上",
        venue: "",
        online: true,
        category: isHackathon ? "黑客松" : "算法竞赛",
        tags,
        isVibeCoding: VIBE_RE.test(blob),
        level: "",
        requirements: "",
        awards: fmtBonus(it.bonus),
        description: String(it.introduction || "").trim(),
        cover: isHackathon ? "🌐" : "🏆",
      });
    }
    console.log(`[tianchi] collected ${out.length} active contests`);
  } catch (e) {
    console.warn("[tianchi] failed:", (e as Error).message);
  }
  return out;
}
