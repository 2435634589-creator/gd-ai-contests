# 上线执行手册（代码侧已完成，剩余外部操作）

> 本仓库代码侧已完成：数据层迁移 `@libsql/client`、GitHub Actions 采集/校验/备份、SEO/合规页、OG 图、ISR。
> 以下步骤需要你在有 `gh` / `turso` / `vercel` CLI 的机器上执行，或直接在网页控制台操作。

## 0. 前置账号
- GitHub（建议公共仓库，免费 Actions）
- Turso（免费档）
- Vercel（Hobby 免费档，用 GitHub 登录）
- Cloudflare（买域名，.com ≈ $10.65/年）

## 1. 推送代码到 GitHub
```bash
# 在 guangdong-ai-contests 目录下
gh repo create gd-ai-contests --public --source=. --remote=origin --push
# 或手动：先建空仓库，再
# git remote add origin https://github.com/<you>/gd-ai-contests.git
# git push -u origin main
```

## 2. 创建 Turso 数据库并配置 Secrets
```bash
turso auth login
turso db create gd-ai-contests
# 记下 URL：
turso db show gd-ai-contests --url
# 创建 token：
turso db tokens create gd-ai-contests

# 写入 GitHub Secrets（供 Actions 每日采集/备份使用）
gh secret set TURSO_URL --body "libsql://<org>-<db>.turso.io"
gh secret set TURSO_AUTH_TOKEN --body "<token>"
```

## 3. 验证 GitHub Actions
- 打开 GitHub 仓库 → Actions → `daily-crawl` → `Run workflow` 手动触发一次。
- 通过后每天 UTC 07:00（北京 15:00）自动采集。
- 若 Devpost 在 Actions 直连仍 202：
  ```bash
  gh secret set HTTPS_PROXY --body "http://your-proxy:port"
  ```
  工作流已自动读取 `HTTPS_PROXY` secret（为空则直连）。
- `weekly-backup` 每周一自动导出 JSON artifact，也可手动触发。

## 4. 部署到 Vercel
```bash
vercel login
# 在项目目录关联并首次部署
vercel link
vercel env add TURSO_URL production
vercel env add TURSO_AUTH_TOKEN production
vercel --prod
```
或网页版：Vercel → Import Git Repository → 选择刚推送的仓库 → 添加环境变量 `TURSO_URL` / `TURSO_AUTH_TOKEN`（Production + Preview）→ Deploy。

## 5. 绑定 Cloudflare 域名
1. Cloudflare Registrar 购买域名（.com 成本价）。
2. DNS 添加：
   - 类型 `CNAME`，名称 `@`，目标 `<your-project>.vercel.app`，开启代理（橙色云）。
3. Vercel 项目 Settings → Domains → 添加你的域名，按提示校验。
4. 在 Vercel 添加环境变量并重新部署：
   ```
   NEXT_PUBLIC_SITE_URL=https://<你的域名>
   ```

## 6. 上线后检查
- `https://<域名>/sitemap.xml`
- `https://<域名>/robots.txt`
- 首页/详情页/收藏/投稿正常
- `https://<域名>/api/crawl` 带 `Authorization: Bearer <CRAWL_SECRET>` 可手动触发（后备）
- UptimeRobot 添加 1 个 HTTP 监控

## 7. 本地已验证项（本次会话）
- `npx tsc --noEmit` 通过
- `npm run validate`：108 行、0 空 source_url、0 重复
- `npm run build` 通过（Next.js 16.3.1 + @libsql/client）
- 本地 `TURSO_URL=file:./data/app.db` 读写正常