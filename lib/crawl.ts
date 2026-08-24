import { client, initDb } from "./db";
import { classifyVibe, dedupHash } from "./pipeline";
import { competeHubConnector } from "./connectors/competeHub";
import { devpostConnector } from "./connectors/devpost";
import { tianchiConnector } from "./connectors/tianchi";
import { curatedRealConnector } from "./connectors/curatedReal";

// 已接入的真实数据源；后续可继续往这里加（赛氪、腾讯云、各校官网…）
// - competeHubConnector: 每日自动从 AI 赛事通抓取真实比赛（首页 + 多关键词搜索，含已结束）
// - devpostConnector: 全球黑客松平台官方 JSON API（线上 + AI 主题；代理感知）
// - tianchiConnector: 阿里云天池内部公开接口（isActive=1 进行中竞赛，全国线上）
// - curatedRealConnector: 联网搜索核实过的真实比赛（官方链接）
const connectors = [
  competeHubConnector,
  devpostConnector,
  tianchiConnector,
  curatedRealConnector,
];

// 采集器抓回来的「原始比赛」结构（字段尚未落库）
export interface RawContest {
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

function nowIso() {
  return new Date().toISOString();
}

// 跑一遍采集流水线：清洗 → 去重(fingerprint) → LLM/规则抽取 → 分类打标 → 入库
export async function runCrawl(): Promise<{
  fetched: number;
  ensured: number;
  total: number;
}> {
  await initDb();
  let fetched = 0;
  const external: RawContest[] = [];

  for (const c of connectors) {
    try {
      const res = await c();
      external.push(...res);
      fetched += res.length;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.warn("[crawl] connector failed:", (e as Error).message);
    }
  }

  const statements = external.map((r) => {
    const vibe = classifyVibe(r);
    return {
      sql: `INSERT OR REPLACE INTO competitions
        (id,name,organizer,source_url,source_site,register_deadline,event_start,event_end,province,city,venue,online,category,tags,is_vibe_coding,level,requirements,awards,description,cover,created_at,updated_at,last_checked,dedup_hash)
        VALUES ($id,$name,$organizer,$sourceUrl,$sourceSite,$registerDeadline,$eventStart,$eventEnd,$province,$city,$venue,$online,$category,$tags,$isVibeCoding,$level,$requirements,$awards,$description,$cover,$createdAt,$updatedAt,$lastChecked,$dedupHash)`,
      args: {
        id: r.id,
        name: r.name,
        organizer: r.organizer,
        sourceUrl: r.sourceUrl,
        sourceSite: r.sourceSite,
        registerDeadline: r.registerDeadline,
        eventStart: r.eventStart,
        eventEnd: r.eventEnd,
        province: r.province || "",
        city: r.city,
        venue: r.venue,
        online: r.online ? 1 : 0,
        category: r.category,
        tags: JSON.stringify(r.tags),
        isVibeCoding: vibe ? 1 : 0,
        level: r.level,
        requirements: r.requirements,
        awards: r.awards,
        description: r.description,
        cover: r.cover || "🏆",
        createdAt: nowIso(),
        updatedAt: nowIso(),
        lastChecked: nowIso(),
        dedupHash: dedupHash(r),
      },
    };
  });

  // 先把真实源抓回来的比赛入库（libsql batch 自动包事务）
  if (statements.length) {
    await client.batch(statements, "write");
  }

  const totalRs = await client.execute(
    "SELECT COUNT(*) AS c FROM competitions"
  );
  const total = Number(totalRs.rows[0]?.c ?? 0);
  return { fetched, ensured: 0, total };
}