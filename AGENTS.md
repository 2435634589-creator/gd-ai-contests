<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# 项目交接文档：全国 AI 赛事雷达（guangdong-ai-contests）

## 1. 项目定位
- 聚合「全国 + 全球线上」AI / Vibe Coding 赛事，当前 **108 条全部真实来源**（新 Agent 已重新采集过；数量随每日 crawl 变化）。
- 技术栈：Next.js 16.3.1 App Router、React 19.2.8、TypeScript 5、Tailwind CSS v4、better-sqlite3 13.0.3。
- 数据源（4 个）：competeHub(自动) / Devpost(自动) / 阿里云天池(自动) / 人工核验(静态)。

## 2. 关键目录与文件
```
app/                          页面：page / contest/[id] / collections / submit
app/api/crawl/route.ts        每日采集端点（GET/POST，可选 Bearer CRAWL_SECRET）
components/                   ContestCard / Filters / StatusBadge / CollectButton / RemindButton / Header / SWRegister
lib/db.ts                     SQLite 数据层（建表/查询/facets，rowToContest 计算 status）
lib/crawl.ts                  采集流水线；connectors = [competeHub, devpost, tianchi, curatedReal]
lib/connectors/competeHub.ts  competehub.dev/zh（首页 + 搜索接口，支持无年日期）
lib/connectors/devpost.ts     Devpost 官方 API；代理感知 CONNECT 隧道
lib/connectors/tianchi.ts     天池内部 API；按 sourceUrl 去重
lib/connectors/curatedReal.ts 人工核验静态数组
lib/status.ts / pipeline.ts / source.ts / types.ts  状态/去重/真实源判定/类型
data/app.db                   SQLite（.gitignore，运行生成）
Dockerfile / docker-compose.yml / docker-entrypoint.sh  本地容器化
deploy/                       docker-compose.prod.yml + Caddyfile + README.md（生产部署模板）
```

## 3. 运行命令（具体值）
- 本地开发：`npm run dev` → http://localhost:5273
- Docker 本地：`docker compose up -d --build` → http://localhost:3000
- 类型检查：`npx tsc --noEmit`
- 采集：`npm run crawl`；本机 Devpost 需代理，先 `$env:HTTPS_PROXY="http://127.0.0.1:7890"`
- 数据同步到 Docker：
  `node "C:\Users\1\WorkBuddy\2026-08-18-23-32-15\debug\checkpoint_db.cjs"`
  `docker compose down -v && docker compose up -d --build`
- 浏览器验证：ego-browser（CDP 9522），脚本见 `C:\Users\1\WorkBuddy\2026-08-18-23-32-15\debug\verify_docker_*.ego.cjs`

## 4. 数据模型 / 采集事实
- 表 `competitions`，主键 id；唯一写入路径 `runCrawl()`（upsert by id）。
- id 前缀：ch_ / dp_ / tc_ / real_。
- 当前数据量：108（Devpost 46、天池 25、competeHub 24、人工 13）；`DUP_IDS=[]`，`source_url` 全非空。
- competeHub：首页 + SEARCH_KEYWORDS 搜索接口（vibe/黑客松/大模型/人工智能/agent/智能体/hackathon/ai编程），URL 去重，`MAX_DETAILS=80`；详情"报名截止"常无年份（如"8月25日"），`cnDateToIso` 用赛事开始年推断。
- Devpost：`/api/hackathons?status[]=upcoming|open&per_page=50&page=N`；过滤线上+AI；本机直连 202 空壳，必须走代理；生产直连通常可行。
- 天池：`https://tianchi.aliyun.com/v3/proxy/competition/api/race/page?visualTab=&raceName=&pageNum=1&isActive=1&pageSize=100`，免鉴权 JSON；只取进行中/报名中；SKIP_RE 过滤学习赛/Baseline 等；连接器按 sourceUrl 去重（同一大赛多个 raceId 指向同一入口）。
- 状态由 `lib/status.ts` 按 registerDeadline/eventStart/eventEnd 计算；空截止时卡片显示 "—"。

## 5. 关键技术决策（不可回退）
- 全国化：收录 AI 相关 + 中国任何省份或线上；UI 筛选用省份 + 线上/线下。
- 清除示例数据：seed.json 为空；crawl 不再灌种子；展示层 `isRealSource()` 兜底。
- SW 禁用：SWRegister 注销全部 SW + public/sw.js 为自毁 kill-switch（历史 RSC 缓存 bug）。
- Docker 化：output standalone + named volume `gd_data` 存 SQLite；entrypoint 首次从镜像 seed app.db 复制；**不要 bind-mount ./data**（WAL 跨文件系统 IOERR）。
- 部署方向：**已商定（2026-08-24）：Vercel Hobby（免费托管）+ Cloudflare 域名（.com ≈ $10.65/年）+ Turso 云 SQLite（libsql 免费档）+ GitHub Actions 每日采集**。完整计划见 `PLAN-部署-Vercel-Turso.md`（Step 1–6 + 验收清单 + 风险对策）。已弃：国内备案（太慢）、海外 VPS（要维护）、纯 Cloudflare Pages（Next16 适配风险）、EdgeOne（需重写数据层）。国内 CDN/网速本阶段不考虑。
- 变现：海外托管只能 Google AdSense（国内百度联盟需备案）；AdSense 收款经 Payoneer/Wise/PingPong 提现到国内银行卡；更快变现是赛事主办方赞助/上榜位 + 抖音私域。

## 6. 踩过的坑（已修复）
1. 卡片点击无响应 → stretched-link 覆盖层 + 收藏按钮 relative z-10。
2. 详情页转圈 → 旧 SW 缓存 RSC；已彻底禁用 SW + kill-switch。
3. Docker SQLite WAL IOERR_SHMOPEN → named volume + checkpoint 固化 seed。
4. 线上比赛误标"广东" → province DEFAULT '' + 迁移清历史。
5. better-sqlite3 无 TS 类型 → types/better-sqlite3.d.ts 自建声明。
6. competeHub 首页只列活跃 → 已接搜索接口（含已结束）。
7. Devpost 直连 202 → 代理感知 CONNECT 隧道。
8. SPA 找不到接口 → 用 ego-browser `performance.getEntriesByType('resource')` 找内部 XHR（天池接口由此发现）。
9. 数据质检：
   - 欧莱雅重复（tc_38/tc_532495 同 sourceUrl）→ 连接器按 sourceUrl 去重 + debug/cleanup_qa_data.cjs 清理存量。
   - 福州截止 8.16→8.25（源站延期 + 无年日期解析失败）→ cnDateToIso 支持无年 + 直接 UPDATE。
   - 空报名截止显示空白 → ContestCard 显示 "—"。
   - footer/metadata 品牌口误 → 已改"全国 AI 赛事雷达"，去掉"演示项目"。
10. runCrawl 只 upsert 不删旧行 → 不做盲目 prune（competeHub 轮换窗口），用一次性清理 + 连接器去重防复发。
11. 天池系列赛状态误判（Q力星期四 tc_39）：
    - 症状：`isSeries=1` 的顶级 raceEndTime 很远（如 2027-07-31），实际子赛道 trackList 全部已结束，站点却显示"进行中"。
    - 修复：tianchi.ts 增加 `seriesIsActive()`——系列赛若有 trackList，则只要有任一子赛道未结束才算活跃；`isActive=1` 返回的是全量列表，可用 `debug/cleanup_tianchi_stale.mts` 做"以连接器结果为准"的清理（删除 `tc_%` 中不再返回的旧行；连接器返回 <10 时安全阀不删）。
    - 教训：源 API 的 `raceEndTime` 不一定是真实可报名状态，系列赛必须看子赛道。

## 7. 当前卡点
- 尚未上线公网；**部署方案已定（2026-08-24：Vercel + Turso + Cloudflare 域名 + GitHub Actions）**。代码侧已实施：数据层已迁移 `@libsql/client` 双后端、`.github/workflows/crawl.yml` 每日采集、`sitemap/robots/OG/JSON-LD/隐私/免责`、`backup.yml`；剩余为外部账号/域名/云服务操作，见 `PLAN-部署-Vercel-Turso.md`。
- Vercel 部署需要先迁移数据层；大陆访问 Vercel 免费档无法真正用国内 CDN 加速（需备案/大陆节点），只能靠香港节点/Cloudflare 优选 IP 等缓解。
- Devpost 在生产/服务器直连是否被 202 未验证（若被拦需配 HTTPS_PROXY）。
- 广告收入未开始；AdSense 申请需站点稳定、有内容、有流量；Payoneer 收款链路未注册。

## 8. 下一步具体行动（按优先级）
1. **按 `PLAN-部署-Vercel-Turso.md` 执行部署**（已商定方案）：①迁移 `lib/db.ts` → @libsql/client（双后端：本地 `file:` / 生产 Turso remote）→ ②GitHub 仓库 + Actions 每日采集（**不用 Vercel Cron**：Hobby 每天仅 1 次 + 函数时长限制）→ ③Vercel 部署（ISR）→ ④Cloudflare 域名 → ⑤上线前补齐 → ⑥监控/备份。
2. 上线前补齐：app/sitemap.ts、app/robots.ts、OG/JSON-LD、隐私政策/免责声明页。
3. 每日采集自动化：**GitHub Actions cron（`.github/workflows/crawl.yml`，每天 07:00 UTC）跑 `npm run crawl` 直连 Turso**（secrets: TURSO_URL / TURSO_AUTH_TOKEN）；`/api/crawl`（CRAWL_SECRET）仅作手动后备，不作为定时手段。若 Devpost 在 Actions 上直连 202，配 HTTPS_PROXY secret。
4. 变现落地：AdSense 账户 + Payoneer；同时联系赛事主办方做赞助/上榜位；抖音→私域承接。
5. 备份与监控：SQLite volume 定期备份；UptimeRobot 免费监控。

## 9. 环境事实
- 本机 dev 5273；Docker 3000（容器名 gd-ai-contests）；DSH GUI 3080。
- ego-browser CDP 9522；调试 Edge CDP 9222。
- 调试脚本在 `C:\Users\1\WorkBuddy\2026-08-18-23-32-15\debug\`（checkpoint_db.cjs、verify_db.cjs、cleanup_qa_data.cjs、probe_spa_apis.ego.cjs、verify_docker_*.ego.cjs）。
- 工作日志：`C:\Users\1\WorkBuddy\2026-08-18-23-32-15\.workbuddy\memory\2026-08-19.md`。
- 部署/变现文档：`C:\Users\1\WorkBuddy\2026-08-18-23-32-15\PLAN-部署与变现-国内腾讯云A.md`（国内路线已弃，仅存档）。