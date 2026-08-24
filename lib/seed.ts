import raw from "./seed.json";
import { simpleHash } from "./util";

interface RawSeed {
  id: string;
  name: string;
  organizer: string;
  sourceUrl: string;
  sourceSite: string;
  registerDeadline: string;
  eventStart: string;
  eventEnd: string;
  city: string;
  venue: string;
  online: boolean;
  category: string;
  tags: string[];
  isVibeCoding: boolean;
  level: string;
  requirements: string;
  awards: string;
  description: string;
  cover: string;
}

// 写入数据库用的行结构（tags 为 JSON 字符串，online 为 0/1）
export interface SeedRow {
  id: string;
  name: string;
  organizer: string;
  sourceUrl: string;
  sourceSite: string;
  registerDeadline: string;
  eventStart: string;
  eventEnd: string;
  province: string;
  city: string;
  venue: string;
  online: number;
  category: string;
  tags: string;
  isVibeCoding: number;
  level: string;
  requirements: string;
  awards: string;
  description: string;
  cover: string;
  createdAt: string;
  updatedAt: string;
  lastChecked: string;
  dedupHash: string;
}

const NOW = "2026-08-18T12:00:00+08:00";

export function seedContests(): SeedRow[] {
  return (raw as RawSeed[]).map((r) => ({
    id: r.id,
    name: r.name,
    organizer: r.organizer,
    sourceUrl: r.sourceUrl,
    // 明确标注为演示/示例数据，避免与真实抓取数据混淆
    sourceSite: "示例数据(演示)",
    registerDeadline: r.registerDeadline,
    eventStart: r.eventStart,
    eventEnd: r.eventEnd,
    province: "广东",
    city: r.city,
    venue: r.venue,
    online: r.online ? 1 : 0,
    category: r.category,
    tags: JSON.stringify(r.tags),
    isVibeCoding: r.isVibeCoding ? 1 : 0,
    level: r.level,
    requirements: r.requirements,
    awards: r.awards,
    description: r.description,
    cover: r.cover,
    createdAt: NOW,
    updatedAt: NOW,
    lastChecked: NOW,
    dedupHash: simpleHash(r.name + "|" + r.organizer + "|" + r.eventStart),
  }));
}
