import { NextRequest, NextResponse } from "next/server";
import { runCrawl } from "@/lib/crawl";

export const dynamic = "force-dynamic";

// 每日自动更新的入口：cron / 外部调度直接打这个端点即触发一次采集。
// 生产环境建议设置 CRAWL_SECRET，调用时带 Authorization: Bearer <secret>。
async function handle(req: NextRequest) {
  const secret = process.env.CRAWL_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }
  const res = await runCrawl();
  return NextResponse.json(res);
}

export async function GET(req: NextRequest) {
  return handle(req);
}

export async function POST(req: NextRequest) {
  return handle(req);
}
