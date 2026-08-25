import type { RawContest } from "../crawl";

// 真实数据源连接器：AI 赛事通（competehub.dev）
// 服务端渲染、含结构化中文字段，可稳定抓取。网站每日自动跑这个连接器。
// 收录范围：全国（中国大陆/港澳台）+ 全球「线上可参加」的 AI / 智能 / Vibe Coding 赛事。

const BASE = "https://www.competehub.dev";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

// 中国省级行政区（含港澳台）：用于识别比赛在哪个省/地区
const CN_PROVINCES = [
  "北京", "上海", "天津", "重庆", "河北", "山西", "辽宁", "吉林", "黑龙江",
  "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南", "湖北", "湖南",
  "广东", "海南", "四川", "贵州", "云南", "陕西", "甘肃", "青海", "台湾",
  "内蒙古", "广西", "西藏", "宁夏", "新疆", "香港", "澳门",
];

// 常见中国主要城市（用于从位置里解析出更具体的 city；省份已单独识别）
const CN_CITIES = [
  "广州", "深圳", "东莞", "佛山", "珠海", "中山", "惠州", "汕头", "江门",
  "湛江", "肇庆", "韶关", "清远", "潮州", "揭阳", "梅州", "河源", "阳江",
  "云浮", "顺德", "杭州", "南京", "苏州", "无锡", "常州", "徐州", "南通",
  "宁波", "温州", "嘉兴", "绍兴", "金华", "合肥", "福州", "厦门", "泉州",
  "漳州", "南昌", "济南", "青岛", "烟台", "潍坊", "郑州", "武汉", "长沙",
  "成都", "绵阳", "贵阳", "昆明", "西安", "兰州", "拉萨", "乌鲁木齐",
  "呼和浩特", "南宁", "海口", "三亚", "银川", "西宁", "哈尔滨", "长春",
  "沈阳", "大连", "石家庄", "太原", "重庆", "成都", "石家庄",
];

// 城市 → 省份 映射：位置里只写了城市名时，据此补齐省份
const CITY_TO_PROVINCE: Record<string, string> = {
  // 广东
  广州: "广东", 深圳: "广东", 东莞: "广东", 佛山: "广东", 珠海: "广东",
  中山: "广东", 惠州: "广东", 汕头: "广东", 江门: "广东", 湛江: "广东",
  肇庆: "广东", 韶关: "广东", 清远: "广东", 潮州: "广东", 揭阳: "广东",
  梅州: "广东", 河源: "广东", 阳江: "广东", 云浮: "广东", 顺德: "广东",
  // 华东
  上海: "上海", 杭州: "浙江", 宁波: "浙江", 温州: "浙江", 嘉兴: "浙江",
  绍兴: "浙江", 金华: "浙江", 台州: "浙江", 南京: "江苏", 苏州: "江苏",
  无锡: "江苏", 常州: "江苏", 徐州: "江苏", 南通: "江苏", 扬州: "江苏",
  镇江: "江苏", 泰州: "江苏", 盐城: "江苏", 合肥: "安徽", 芜湖: "安徽",
  蚌埠: "安徽", 福州: "福建", 厦门: "福建", 泉州: "福建", 漳州: "福建",
  南昌: "江西", 赣州: "江西", 济南: "山东", 青岛: "山东", 烟台: "山东",
  潍坊: "山东", 淄博: "山东", 临沂: "山东", 威海: "山东",
  // 华北华中
  北京: "北京", 天津: "天津", 石家庄: "河北", 唐山: "河北", 保定: "河北",
  郑州: "河南", 洛阳: "河南", 开封: "河南", 新乡: "河南", 武汉: "湖北",
  宜昌: "湖北", 长沙: "湖南", 株洲: "湖南", 湘潭: "湖南", 太原: "山西",
  呼和浩特: "内蒙古", 包头: "内蒙古",
  // 西南
  重庆: "重庆", 成都: "四川", 绵阳: "四川", 德阳: "四川", 宜宾: "四川",
  贵阳: "贵州", 昆明: "云南", 拉萨: "西藏",
  // 西北东北
  西安: "陕西", 咸阳: "陕西", 宝鸡: "陕西", 兰州: "甘肃", 西宁: "青海",
  银川: "宁夏", 乌鲁木齐: "新疆", 哈尔滨: "黑龙江", 长春: "吉林",
  沈阳: "辽宁", 大连: "辽宁",
  // 港澳台
  香港: "香港", 澳门: "澳门", 台北: "台湾", 新北: "台湾", 高雄: "台湾",
  台中: "台湾", 台南: "台湾",
};

const AI_RE =
  /ai|人工智能|智能|大模型|agent|vibe|机器学习|深度学习|神经网络|gpt|llm|机器人|算法|数据分析|大语言模型|多模态|具身/;

// 位置里的「线上」关键词
const ONLINE_RE = /线上|远程|remote|online|混合/i;
// 明确海外线下地点关键词：命中且非线上 = 排除（只收中国现场 + 全球线上）
const OVERSEAS_RE =
  /london|new york|toronto|california|oakland|brooklyn|bangalore|bengaluru|berlin|tokyo|singapore|amsterdam|paris|sydney|melbourne|san francisco|seattle|chicago|boston|stockholm|oslo|helsinki|zurich|dubai|manila|jakarta|kuala lumpur|hanoi|ho chi minh|delhi|mumbai|nairobi|london/i;

// —— 采集入口参数（AGENTS.md §9-1）——
// 区域页 China/All 覆盖全国赛事；首页只列活跃比赛；搜索接口可 SSR 返回（含已结束），逐关键词扩充收录。
const SEARCH_KEYWORDS = [
  "vibe",
  "黑客松",
  "大模型",
  "人工智能",
  "agent",
  "智能体",
  "hackathon",
  "ai编程",
];

const MAX_DETAILS = 150; // 单次 crawl 详情抓取上限（区域页 + 首页 + 全部搜索关键词）
const MAX_SEARCH_LINKS = 50; // 每个搜索关键词最多取多少条详情链接
// 中国区域聚合页：直接收录 China/All 下列出的赛事，避免只依赖首页/搜索漏掉比赛
const REGION_URL = `${BASE}/zh/regions/China/All`;
const RATE_MS = 250; // 详情页抓取间隔
const SEARCH_RATE_MS = 400; // 搜索页抓取间隔（给搜索接口降频）

function pad2(n: string): string {
  return String(+n).padStart(2, "0");
}

// 解析大赛日期。末参数 hintYear 用于「无年份」日期（如 "8月25日"）推断年份：
// competehub 详情里的报名截止常见"8月25日（周二）24:00"（不带年），
// 用开始/结束日期所在的年份补齐，避免识别失败或用错年份。
function cnDateToIso(s?: string, hintYear?: string): string {
  if (!s) return "";
  const m = s.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (m) {
    return `${m[1]}-${pad2(m[2])}-${pad2(m[3])}`;
  }
  const m2 = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (m2) return m2[0];
  const m3 = s.match(/(\d{1,2})月(\d{1,2})日/);
  if (m3) {
    const y =
      (hintYear && /^\d{4}$/.test(hintYear) ? hintYear : "") ||
      String(new Date().getFullYear());
    return `${y}-${pad2(m3[1])}-${pad2(m3[2])}`;
  }
  return "";
}

// 标签在卡片头，值在其后最近的 <p class="text-sm font-medium">VALUE</p>
function extractAfter(html: string, label: string): string {
  const i = html.indexOf(label);
  if (i < 0) return "";
  const seg = html.slice(i, i + 600);
  const m = seg.match(/<p class="text-sm font-medium">([^<]+)<\/p>/);
  return m ? m[1].trim() : "";
}

function extractDate(html: string, label: string): string {
  const i = html.indexOf(label);
  if (i < 0) return "";
  const seg = html.slice(i, i + 300);
  const m = seg.match(/text-muted-foreground">([^<]+)</);
  return m ? cnDateToIso(m[1]) : "";
}

// 从比赛位置文本里提取 省份 和 城市（可能为空字符串）
function parseLocation(loc: string): { province: string; city: string } {
  let province =
    CN_PROVINCES.find((p) => loc.includes(p)) || "";
  // 城市：命中主要城市；或去掉省份后剩下的中文地点片段
  let city =
    CN_CITIES.find((c) => loc.includes(c)) || "";
  // 若省份未直接命中、但识别出城市 → 用城市反查省份
  if (!province && city) {
    province = CITY_TO_PROVINCE[city] || "";
  }
  if (!city && province) {
    const rest = loc.replace(province, "").trim();
    // 取第一个 2~4 字的连续中文段当作城市/区
    const m = rest.match(/[\u4e00-\u9fa5]{2,4}/);
    if (m) city = m[0];
  }
  return { province, city };
}

async function fetchText(url: string): Promise<string> {
  return fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html" },
  }).then((r) => r.text());
}

// 抓单个详情页并解析为 RawContest；不支持/不符合收录范围则返回 null
async function fetchDetail(url: string): Promise<RawContest | null> {
  try {
    const html = await fetchText(url);

    const titleM = html.match(/<title>([\s\S]*?)<\/title>/);
    const rawTitle = titleM ? titleM[1] : "";
    const name = rawTitle.split(" - AI赛事通")[0].trim();
    if (!name) return null;
    // 过滤明显是占位/测试的数据（名称里带"这个"等测试字样）
    if (/这个|测试|placeholder|dummy|example/i.test(name)) return null;
    const category = (rawTitle.split("|")[1] || "").trim();

    const organizer = extractAfter(html, "主办方") || "";
    const location = extractAfter(html, "比赛位置") || "";
    const start = extractDate(html, "开始日期");
    const end = extractDate(html, "结束日期");

    const descM = html.match(/<meta name="description" content="([\s\S]*?)"/);
    const description = descM ? descM[1].trim() : "";

    const isOnline = ONLINE_RE.test(location);
    const isOverseas = OVERSEAS_RE.test(location) && !isOnline;

    // 仅保留 AI / 智能 / Vibe 相关
    const blob = (name + " " + description + " " + category).toLowerCase();
    if (!AI_RE.test(blob)) return null;

    // 收录范围：中国任何省份/地区 或 全球线上可参加；排除海外纯线下
    const { province, city } = parseLocation(location);
    if (isOverseas) return null;
    if (!isOnline && !province && !city) return null; // 无法归到中国地区且非线上 → 跳过

    // 报名截止：优先找显式标签（含无年份的 "8月25日"），否则退化为开始日期。
    // 无年份时用赛事开始日期所在年份（hintYear）推断。
    let deadline = "";
    const hintYear = (start || end || "").slice(0, 4) || undefined;
    const dlM = html.match(
      /报名截止[\s\S]*?(\d{4}年\d{1,2}月\d{1,2}日|\d{4}-\d{2}-\d{2}|\d{1,2}月\d{1,2}日)/
    );
    if (dlM) deadline = cnDateToIso(dlM[1], hintYear);
    else if (start) deadline = start;

    return {
      id: "ch_" + url.split("/").pop(),
      name,
      organizer,
      sourceUrl: url,
      sourceSite: "AI赛事通(competehub)",
      registerDeadline: deadline,
      eventStart: start,
      eventEnd: end,
      province: province || (isOnline ? "" : ""),
      city: isOnline ? "线上" : city || province || location || "",
      venue: "",
      online: isOnline,
      category: category || "AI赛事",
      tags: [],
      isVibeCoding: /vibe|自然语言|ai\s*编程|ai编程|大模型编程|agentic/.test(blob),
      level: "",
      requirements: "",
      awards: "",
      description,
      cover: isOnline ? "🌐" : "🏆",
    };
  } catch (e) {
    console.warn("[competeHub] detail failed:", (e as Error).message);
    return null;
  }
}

// 聚合详情链接：首页（活跃比赛）+ 各搜索关键词页（含已结束），URL 去重
async function collectLinks(): Promise<string[]> {
  const links = new Set<string>();

  // 首页（活跃比赛）
  try {
    const home = await fetchText(BASE + "/zh");
    for (const m of home.matchAll(/href="(\/zh\/competitions\/[^"]+)"/g)) {
      links.add(m[1]);
    }
  } catch (e) {
    console.warn("[competeHub] homepage fetch failed:", (e as Error).message);
  }

  // 中国区域聚合页（China/All），直接收录该页全部赛事，减少漏抓
  try {
    const region = await fetchText(REGION_URL);
    for (const m of region.matchAll(/href="(\/zh\/competitions\/[^"]+)"/g)) {
      links.add(m[1]);
    }
    console.log(
      `[competeHub] China/All region → unique links total ${links.size}`
    );
  } catch (e) {
    console.warn("[competeHub] region page fetch failed:", (e as Error).message);
  }

  // 搜索接口（含已结束赛事，逐关键词扩充）
  for (const kw of SEARCH_KEYWORDS) {
    try {
      const page = await fetchText(
        `${BASE}/zh/competitions?search=${encodeURIComponent(kw)}`
      );
      let count = 0;
      for (const m of page.matchAll(/href="(\/zh\/competitions\/[^"]+)"/g)) {
        links.add(m[1]);
        if (++count >= MAX_SEARCH_LINKS) break;
      }
      console.log(
        `[competeHub] search "${kw}" → collected ${count} raw links (unique total ${links.size})`
      );
    } catch (e) {
      console.warn(`[competeHub] search "${kw}" failed:`, (e as Error).message);
    }
    await new Promise((r) => setTimeout(r, SEARCH_RATE_MS));
  }

  return [...links].slice(0, MAX_DETAILS);
}

export async function competeHubConnector(): Promise<RawContest[]> {
  const links = await collectLinks();
  const out: RawContest[] = [];
  for (const l of links) {
    const url = BASE + l;
    const contest = await fetchDetail(url);
    if (contest) out.push(contest);
    await new Promise((r) => setTimeout(r, RATE_MS));
  }
  console.log(
    `[competeHub] collected ${out.length} relevant contests from ${links.length} detail pages`
  );
  return out;
}
