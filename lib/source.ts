// 判断一条比赛是否拥有【真实官方来源】。
// 用于屏蔽示例/演示数据的 example.com 占位链接，避免详情页渲染出假的「官方来源」。
export function isRealSource(c: {
  sourceUrl?: string;
  sourceSite?: string;
}): boolean {
  const u = (c.sourceUrl || "").trim();
  if (!u) return false;
  // 占位/示例域名一律不算真实来源
  if (/^https?:\/\/([^/]*\.)?example\.(com|org|net)/i.test(u)) return false;
  if (/^https?:\/\/localhost([:/]|$)/i.test(u)) return false;
  // 明确标注为示例/演示的数据不算真实来源
  if (/示例|演示|demo/i.test(c.sourceSite || "")) return false;
  return /^https?:\/\//i.test(u);
}
