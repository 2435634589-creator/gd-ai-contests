# 部署方案（已商定）：Vercel + Cloudflare 域名 + Turso 数据库 + GitHub Actions 采集

> 定稿日期：2026-08-24　｜　决策人：用户 + 本 Agent　｜　状态：**未实施，待新 Agent 执行**

## 0. 一句话方案

**Vercel（Hobby 免费档托管）+ Cloudflare Registrar 域名（.com ≈ $10.65/年）+ Turso 云 SQLite（libsql，免费）+ GitHub Actions 每日定时采集**。整个方案硬成本 = 域名钱，每年约 ¥80。

## 1. 为什么选它（决策理由）

| 候选方案 | 结论 | 原因 |
|---|---|---|
| **Vercel + Turso**（选定） | ✅ 采用 | 托管 $0；对 Next.js 原生支持零适配；自动 HTTPS；GitHub 自动部署；Turso 与 SQLite 语法兼容，迁移成本最小 |
| 海外 VPS + Docker（deploy/ 模板） | ❌ 放弃 | 免改代码，但年费 ¥100–400 + 自己维护服务器（更新/监控/备份） |
| 纯 Cloudflare Pages | ❌ 放弃 | 也免费，但 Next.js 16 在 CF Pages 的适配有兼容性风险 |
| EdgeOne Pages | ❌ 放弃 | 无法跑 better-sqlite3 原生模块，需重写数据层 |
| 国内备案路线 | ❌ 已弃（存档） | 备案 1–2 周太慢 |

- **国内 CDN / 国内网速：本阶段明确不考虑**（用户拍板）。vercel 域名在大陆可达性时好时坏属已知可接受；未来想要更快再走 CF 橙云/备案路线。
- 变现：Google AdSense（需隐私政策页）+ 赛事主办方赞助/上榜位 + 抖音私域。

## 2. 目标架构

```
GitHub Actions（每天 1 次 cron）          Turso Cloud (libsql)          Vercel Hobby
┌──────────────────────────┐   写入   ┌──────────────────┐   读取   ┌────────────────────┐
│ npm run crawl            │ ──────▶ │ 免费档 9GB 存储   │ ◀────── │ Next.js 16 SSR/ISR  │
│ （tsx scripts/crawl.ts） │         │ SQLite 语法兼容   │         │ xxx.vercel.app      │
│ Devpost 必要时走代理     │         └──────────────────┘         └─────────▲──────────┘
└──────────────────────────┘                                              │CNAME
                                                          Cloudflare 域名（.com 成本价）──┘
```

## 3. 成本拆解

| 项 | 产品 | 成本 |
|---|---|---|
| 托管 / CDN / HTTPS | Vercel Hobby | $0（100GB 带宽/月） |
| 数据库 | Turso | $0（免费档 9GB 存储 + 行读配额，112 条赛事规模绰绰有余） |
| 定时采集 | GitHub Actions | $0（公共仓库 2000 分钟/月） |
| 域名 | Cloudflare Registrar | .com ≈ **$10.65/年**（成本价无加价；**不买 .ai**，被炒到 $76+/年） |
| 监控 | UptimeRobot | $0 |

## 4. 关键技术约束（为什么采集不走 Vercel）

- **Vercel Hobby 的 Cron 限制：每天仅 1 次**。
- **Vercel Serverless 函数时长：默认 10s，最大 ~60s**（Hobby）；而 crawl 跑 4 个源+80 个详情页需要几十秒到几分钟，会超时。
- → **采集放 GitHub Actions**（无时长限制、失败可重试、日志可见），Vercel 只读渲染。`app/api/crawl/route.ts` 保留作手动后备（带 CRAWL_SECRET），但不作定时手段。

## 5. 分步实施（新 Agent 按此执行）

### Step 1　数据层迁移：better-sqlite3 → @libsql/client

- 主要改动：**`lib/db.ts`**（唯一读写入口）、`lib/crawl.ts`、`scripts/crawl.ts`，以及所有 import db 的页面/组件调用点。
- **策略：环境变量切换双后端**（在 `lib/db.ts` 内封装适配层）：
  - 本地开发：`TURSO_URL=file:./data/app.db`（@libsql/client 本地文件模式，SQLite 语法原样）
  - 生产/采集：`TURSO_URL=libsql://<org>-<db>.turso.io` + `TURSO_AUTH_TOKEN`
- 注意点：
  - better-sqlite3 是**同步** API（`.prepare().all/get/run`）；libsql 是**异步** API（`client.execute()`）→ 全链路 async/await（Next.js Server Components 原生支持 async）。
  - upsert 用 `INSERT ... ON CONFLICT(id) DO UPDATE`（SQLite 语法，libsql 兼容）。
  - `rowToContest`/`status` 计算逻辑不动。
  - better-sqlite3 依赖项可从 package.json 移除（Docker 模板同步弃用，见下）。
- 验证：`npx tsc --noEmit` → 本地 dev 页面正常 → `npm run crawl` 结果与迁移前一致。
- ⚠️ Next.js 16 有 breaking changes：**写代码前先读 `node_modules/next/dist/docs/` 中相关指南**。

### Step 2　建 GitHub 仓库 + Actions 每日采集

1. 推送代码到 GitHub（公共仓库即可享受免费 Actions）。
2. 创建 Turso 数据库（turso CLI 或网页控制台），记下 URL + token。
3. 仓库 Secrets：`TURSO_URL`、`TURSO_AUTH_TOKEN`。
4. 新增 `.github/workflows/crawl.yml`：

```yaml
name: daily-crawl
on:
  schedule:
    - cron: '0 7 * * *'        # 每天 UTC 07:00 = 北京 15:00
  workflow_dispatch: {}
jobs:
  crawl:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run crawl
        env:
          TURSO_URL: ${{ secrets.TURSO_URL }}
          TURSO_AUTH_TOKEN: ${{ secrets.TURSO_AUTH_TOKEN }}
          # 若 Devpost 直连仍 202，用 secret 配代理（GitHub Actions 机器在海外，大概率不需要）
          HTTPS_PROXY: ${{ secrets.HTTPS_PROXY || '' }}
```

5. **Devpost 生产直连验证**：Actions runner（us-east 海外机）直连 Devpost 大概率 OK（202 是国内网络现象）；若仍 202 → 加代理 secret。
6. 建议在 workflow 里加数据校验步骤（断言：条数合理、`source_url` 全非空、无 DUP_IDS），失败标红便于发现。

### Step 3　Vercel 部署

1. vercel.com 用 GitHub 账号登录 → Import 仓库 → 框架自动识别 Next.js → 构建命令默认。
2. 环境变量：`TURSO_URL`、`TURSO_AUTH_TOKEN`（Production + Preview）。
3. 渲染策略：**ISR（`revalidate: 60` 或更长）**——赛事数据非实时敏感，减少冷启动对免费档额度的消耗。
4. 部署后得到 `xxx.vercel.app`，验证页面 + 详情页正常。

### Step 4　域名接入（Cloudflare）

1. Cloudflare Registrar **购买 .com 域名**（成本价 $10.65/年，无需备案）。
2. 域名 nameserver 自动指向 Cloudflare；DNS 添加记录：`@  CNAME  <vercel 分配的域名>`（apex 用 CNAME 即可，CF 支持 flattening），可选开橙色云代理。
3. Vercel 项目 Settings → Domains → 添加域名，按提示完成校验。

### Step 5　上线前补齐（AGENTS.md 第 8 节遗留项）

- [ ] `app/sitemap.ts`（全部赛事详情页 URL）
- [ ] `app/robots.ts`
- [ ] OG 图 + JSON-LD（首页 + 详情页）
- [ ] 隐私政策 / 免责声明页（AdSense 审核必需）
- [ ] footer/metadata 品牌文案已统一"全国 AI 赛事雷达"（已做过，复查即可）

### Step 6　监控与备份

- UptimeRobot 免费监控（50 个免费监控点，取 1 个给域名）。
- 备份：Turso 免费档自带基础备份；可选加一个 GitHub Actions 每周导出 JSON 到 artifact（低成本保险）。

## 6. 验收清单

- [ ] 本地：迁移后 `npm run dev` 正常、`npm run crawl` 与迁移前行为一致
- [ ] Actions：`workflow_dispatch` 手动触发 crawl 成功，Turso 中行数正常更新
- [ ] Vercel：`xxx.vercel.app` 首页/详情页/收藏/投稿均正常，赛事数量与 DB 一致
- [ ] 域名：自定义域名 HTTPS 生效，`sitemap.xml` / `robots.txt` 可访问
- [ ] `/api/crawl`（带 CRAWL_SECRET）可手动触发作为后备

## 7. 风险与对策

| 风险 | 对策 |
|---|---|
| Devpost 生产直连 202 | Actions 环境配 HTTPS_PROXY secret |
| Turso 免费配额超限 | 112 条规模远用不满；真超限再考虑付费档或查询优化 |
| Vercel 免费档带宽/构建超限 | 小流量站远够；ISR 减少重复计算 |
| 国内访问 vercel 时好时坏 | 本阶段接受；未来可上 CF 橙色云代理缓解，或再议备案 |

## 8. 相关文件与事实

- 项目：`guangdong-ai-contests/`（Next.js 16.3.1、React 19.2.8、TS5、Tailwind v4）
- 当前数据：**108 条**（Devpost 46 / 天池 25 / competeHub 24 / 人工核验 13），`DUP_IDS=[]`，全真实来源
- 数据层：`lib/db.ts`（唯一读写入口）、`lib/crawl.ts`（runCrawl upsert by id）、`scripts/crawl.ts`
- 连接器：competeHub / devpost / tianchi / curatedReal；本机 Devpost 需代理 `HTTPS_PROXY=http://127.0.0.1:7890`
- 旧部署资产（弃用但保留）：`Dockerfile`、`docker-compose.yml`、`deploy/`（海外 VPS 模板）
- 历史文档（存档）：`PLAN-部署与变现-国内腾讯云A.md`（国内路线已弃）