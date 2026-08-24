import {
  createClient,
  type Client,
  type InValue,
  type Row,
} from "@libsql/client";
import fs from "node:fs";
import path from "node:path";
import { seedContests } from "./seed";
import { computeStatus } from "./status";
import type { Contest, ContestStatus } from "./types";

// 双后端：本地默认 file: 模式（SQLite 文件），生产/采集用 Turso remote。
// TURSO_URL=file:./data/app.db  或  TURSO_URL=libsql://<org>-<db>.turso.io
const rawUrl = process.env.TURSO_URL;
const isFileMode = !rawUrl || rawUrl.startsWith("file:");
const dataDir = path.join(process.cwd(), "data");

if (isFileMode) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbUrl = rawUrl ?? `file:${path.join(dataDir, "app.db")}`;

export const client: Client = createClient({
  url: dbUrl,
  authToken: process.env.TURSO_AUTH_TOKEN,
  timeout: 5000, // 本地文件并发时避免立即 SQLITE_BUSY；远程客户端会忽略
});

let initPromise: Promise<void> | null = null;

/** 确保表结构和历史数据迁移已执行。所有 db 操作前都应 await 本函数。 */
export function initDb(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      await client.executeMultiple(`
CREATE TABLE IF NOT EXISTS competitions (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  organizer TEXT,
  source_url TEXT,
  source_site TEXT,
  register_deadline TEXT,
  event_start TEXT,
  event_end TEXT,
  province TEXT DEFAULT '',
  city TEXT,
  venue TEXT,
  online INTEGER DEFAULT 0,
  category TEXT,
  tags TEXT,
  is_vibe_coding INTEGER DEFAULT 0,
  level TEXT,
  requirements TEXT,
  awards TEXT,
  description TEXT,
  cover TEXT,
  created_at TEXT,
  updated_at TEXT,
  last_checked TEXT,
  dedup_hash TEXT
);
`);

      // 数据迁移：旧库曾以 '广东' 作为 province 默认值，全国化后
      // 线上比赛不属于任何省份，把历史 online=1 行的省（广东）清掉。
      try {
        await client.execute(
          `UPDATE competitions SET province = '' WHERE online = 1 AND province = '广东'`
        );
      } catch {
        /* 迁移失败不影响读取 */
      }

      await seedIfEmpty();
    })();
  }
  return initPromise;
}

async function seedIfEmpty() {
  // 仅当库完全为空时尝试播种；seed.json 现已清空（示例数据已移除），
  // 真实数据由 crawl（真实源连接器）写入，此处不再填充示例。
  const rs = await client.execute("SELECT COUNT(*) AS c FROM competitions");
  const c = Number(rs.rows[0]?.c ?? 0);
  if (c > 0) return;
  const rows = seedContests();
  if (rows.length === 0) return;

  const statements = rows.map((r) => ({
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
      province: r.province,
      city: r.city,
      venue: r.venue,
      online: r.online,
      category: r.category,
      tags: r.tags,
      isVibeCoding: r.isVibeCoding,
      level: r.level,
      requirements: r.requirements,
      awards: r.awards,
      description: r.description,
      cover: r.cover,
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
      lastChecked: r.lastChecked,
      dedupHash: r.dedupHash,
    },
  }));

  await client.batch(statements, "write");
  // eslint-disable-next-line no-console
  console.log(`[db] seeded ${rows.length} contests`);
}

export interface ContestFilters {
  q?: string;
  cat?: string;
  province?: string;
  mode?: "all" | "offline" | "online";
  vibe?: boolean;
  sort?: "deadline" | "recent";
}

function rowToContest(r: Row): Contest {
  return {
    id: String(r.id),
    name: String(r.name ?? ""),
    organizer: String(r.organizer ?? ""),
    sourceUrl: String(r.source_url ?? ""),
    sourceSite: String(r.source_site ?? ""),
    registerDeadline: String(r.register_deadline ?? ""),
    eventStart: String(r.event_start ?? ""),
    eventEnd: String(r.event_end ?? ""),
    province: String(r.province ?? "广东"),
    city: String(r.city ?? ""),
    venue: String(r.venue ?? ""),
    online: !!r.online,
    category: String(r.category ?? ""),
    tags: r.tags ? JSON.parse(String(r.tags)) : [],
    isVibeCoding: !!r.is_vibe_coding,
    level: String(r.level ?? ""),
    requirements: String(r.requirements ?? ""),
    awards: String(r.awards ?? ""),
    description: String(r.description ?? ""),
    cover: String(r.cover ?? "🏆"),
    status: computeStatus(
      String(r.register_deadline),
      String(r.event_start),
      String(r.event_end)
    ),
    createdAt: String(r.created_at ?? ""),
    updatedAt: String(r.updated_at ?? ""),
  };
}

export async function getContests(f: ContestFilters = {}): Promise<Contest[]> {
  await initDb();
  const where: string[] = [];
  const params: Record<string, InValue> = {};
  if (f.q) {
    where.push(
      "(name LIKE $q OR organizer LIKE $q OR description LIKE $q OR tags LIKE $q)"
    );
    params.q = `%${f.q}%`;
  }
  if (f.cat) {
    where.push("category = $cat");
    params.cat = f.cat;
  }
  if (f.province) {
    where.push("province = $province");
    params.province = f.province;
  }
  if (f.mode === "online") where.push("online = 1");
  if (f.mode === "offline") where.push("online = 0");
  if (f.vibe) where.push("is_vibe_coding = 1");

  const order =
    f.sort === "recent" ? "created_at DESC" : "register_deadline ASC";
  const sql = `SELECT * FROM competitions ${
    where.length ? "WHERE " + where.join(" AND ") : ""
  } ORDER BY ${order}`;
  const rs = await client.execute({ sql, args: params });
  return rs.rows.map(rowToContest);
}

export async function getContest(id: string): Promise<Contest | null> {
  await initDb();
  const rs = await client.execute({
    sql: "SELECT * FROM competitions WHERE id = ?",
    args: [id],
  });
  const r = rs.rows[0];
  return r ? rowToContest(r) : null;
}

export async function getFacets(): Promise<{
  categories: string[];
  provinces: string[];
}> {
  await initDb();
  const catsRs = await client.execute(
    "SELECT DISTINCT category FROM competitions ORDER BY category"
  );
  const provincesRs = await client.execute(
    "SELECT DISTINCT province FROM competitions WHERE province IS NOT NULL AND province != '' AND province != '线上' ORDER BY province"
  );
  return {
    categories: catsRs.rows.map((x) => String(x.category)),
    provinces: provincesRs.rows.map((x) => String(x.province)),
  };
}