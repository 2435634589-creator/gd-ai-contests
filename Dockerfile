# ---------- 依赖安装阶段 ----------
FROM node:22-slim AS deps
WORKDIR /app
# better-sqlite3 原生模块编译所需系统依赖
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 make g++ \
  && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci

# ---------- 构建阶段 ----------
FROM node:22-slim AS build
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
# 构建时不需要真实数据库（运行时挂载）；用内存库避免构建流程卡在原生模块上
RUN npm run build

# ---------- 运行阶段 ----------
FROM node:22-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

# 复制 standalone 产物（含 server.js 与精简 node_modules）
COPY --from=build /app/.next/standalone ./
# 静态资源（CSS/JS/图片）
COPY --from=build /app/.next/static ./.next/static
# public 下的静态文件（sw.js、manifest、图标、favicon）
COPY --from=build /app/public ./public
# 种子数据库快照（构建期捕获的当前真实数据；仅用于首次初始化）
COPY --from=build /app/data/app.db /app/seed/app.db
# 入口脚本：首次启动用种子初始化数据卷
COPY docker-entrypoint.sh /app/docker-entrypoint.sh
RUN chmod +x /app/docker-entrypoint.sh && mkdir -p /app/data

EXPOSE 3000
ENTRYPOINT ["/app/docker-entrypoint.sh"]
