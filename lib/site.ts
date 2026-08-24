export const SITE_NAME = "全国 AI 赛事雷达";
export const SITE_DESCRIPTION =
  "实时聚合全国 AI 与 Vibe Coding 相关比赛信息，每日自动更新。";
export const SITE_TAGLINE = "AI / Vibe Coding 赛事雷达";

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

// 生产环境建议设置 NEXT_PUBLIC_SITE_URL（如 https://example.com）；
// Vercel 未设置时回退到项目生产 URL；本地默认 localhost:5273。
export const SITE_URL = normalizeUrl(
  process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.VERCEL_PROJECT_PRODUCTION_URL ||
    "http://localhost:5273"
);