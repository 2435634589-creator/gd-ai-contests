# 生产部署说明（腾讯云国内轻量 38 元/年 + 备案 路线）

## 一、服务器准备
```bash
# SSH 登录后
curl -fsSL https://get.docker.com | bash
systemctl enable --now docker
```

## 二、上传项目到服务器
```bash
# 本地（项目根目录外）打 tar，排除 node_modules/.next/本地 DB
tar --exclude=node_modules --exclude=.next --exclude=data/app.db* \
  -czf gd-ai-contests.tgz -C .. guangdong-ai-contests

scp gd-ai-contests.tgz root@服务器IP:/opt/
ssh root@服务器IP "mkdir -p /opt/gd && tar -xzf /opt/gd-ai-contests.tgz -C /opt/gd --strip-components=1"
```

## 三、启动
```bash
cd /opt/gd
docker compose -f deploy/docker-compose.prod.yml up -d --build
curl -I http://127.0.0.1:3000   # 应 200
```

## 四、HTTPS 反代（Caddy 自动证书）
```bash
apt install -y caddy
cp deploy/Caddyfile /etc/caddy/Caddyfile
# 编辑 Caddyfile 把 example.com 换成你的域名
systemctl enable --now caddy
```

## 五、每日采集（二选一）
1. 调用内置端点（推荐，服务器上直跑）：
   ```bash
   # 先确认 /api/crawl 可用；若 Devpost 直连 202，在 docker-compose.prod.yml 注入 HTTPS_PROXY
   CRON_SECRET=你的随机密钥
   curl -fsS -H "Authorization: Bearer $CRON_SECRET" https://你的域名/api/crawl
   ```
   crontab：`0 2 * * * curl -fsS ...`
2. 宿主机跑 crawl 后重建（适合手动更新，见 AGENTS.md §9）

## 六、备份
```bash
# SQLite 在 named volume，备份到宿主机
docker run --rm -v gd-ai-contests_gd_data:/data -v /opt/backup:/backup alpine \
  cp /data/app.db /backup/app-$(date +%F).db
```

## 七、更新代码
```bash
cd /opt/gd
# 注意：up -d --build 不删 volume；down -v 会清空数据库，除非备份
docker compose -f deploy/docker-compose.prod.yml up -d --build
```