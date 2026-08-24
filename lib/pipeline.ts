import type { RawContest } from "./crawl";

// Vibe Coding 判定关键词（规则兜底，真实场景可叠加 LLM 分类）
const VIBE_KEYWORDS = [
  "vibe coding",
  "vibe-coding",
  "自然语言编程",
  "ai 编程",
  "ai编程",
  "agentic",
  "智能体编程",
  "大模型编程",
  "ai 原生",
];

// 判定一条比赛是否属于 Vibe Coding 类
export function classifyVibe(r: RawContest): boolean {
  const text = [r.name, r.description, r.category, ...r.tags].join(" ").toLowerCase();
  return VIBE_KEYWORDS.some((k) => text.includes(k));
}

// 内容指纹：同名 + 同举办方 + 同开始时间 视为同一场比赛（去重）
export function dedupHash(r: RawContest): string {
  let h = 5381;
  const s = r.name + "|" + r.organizer + "|" + r.eventStart;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(16);
}
