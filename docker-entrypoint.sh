#!/bin/sh
set -e

# 首次启动：若数据卷里还没有数据库，从镜像内置的种子快照初始化（当前 6 条真实数据）。
# 之后数据写入 named volume（Linux 原生文件系统，WAL 模式正常工作）。
if [ ! -f /app/data/app.db ]; then
  echo "[entrypoint] initializing database from seed snapshot..."
  mkdir -p /app/data
  cp /app/seed/app.db /app/data/app.db
  echo "[entrypoint] done. DB seeded."
else
  echo "[entrypoint] database already present in volume, reusing it."
fi

exec node server.js
