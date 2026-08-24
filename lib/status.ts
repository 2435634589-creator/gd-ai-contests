import type { ContestStatus } from "./types";

// 把「日期字符串」当作 Asia/Shanghai 当天 0 点处理
function toTs(s: string): number {
  return new Date(s + "T00:00:00+08:00").getTime();
}

// 根据报名截止 / 比赛起止动态计算比赛状态
export function computeStatus(
  registerDeadline: string,
  eventStart: string,
  eventEnd: string,
  now: number = Date.now()
): ContestStatus {
  const end = toTs(eventEnd);
  if (now > end) return "已结束";
  const start = toTs(eventStart);
  if (now >= start) return "进行中";
  const dl = toTs(registerDeadline);
  if (now > dl) return "报名截止";
  return "招募中";
}
