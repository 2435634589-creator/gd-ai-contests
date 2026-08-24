import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // @libsql/client 的本地 file: 模式底层使用 libsql 原生模块，必须排除出打包
  serverExternalPackages: ["@libsql/client", "libsql"],
};

export default nextConfig;
