import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @libsql/client 的本地 file: 模式底层使用 libsql 原生模块，必须排除出打包
  serverExternalPackages: ["@libsql/client", "libsql"],
  // Docker 部署：产生自包含的 standalone 产物（含精简 node_modules 与 server.js）
  output: "standalone",
};

export default nextConfig;
