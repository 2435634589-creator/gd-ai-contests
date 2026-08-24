"use client";

import { useEffect } from "react";

// Service Worker 注册组件。
// 这里选择【禁用】SW 而非注册：旧版 sw.js（gdc-v1）会把 Next.js 的 RSC 请求
// 当 HTML 缓存，导致 /contest/[id] 详情页软导航后一直转圈。该 SW 对“赛事雷达”
// 这类在线应用弊大于利（离线缓存价值很低），为避免其继续拦截/缓存请求造成
// 详情页永久转圈，改为在每次加载时注销所有已注册的 SW（并清掉其缓存），
// 不再重新注册。如需恢复离线能力，应改用经过验证的、不缓存 RSC/API 的 sw.js。
export default function SWRegister() {
  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    (async () => {
      try {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      } catch {
        /* 忽略注销异常，不影响主功能 */
      }
      // 顺带清掉旧版 gdc-v1/gdc-v2 遗留缓存，避免其（若被再次注册）回灌脏数据。
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => /^gdc(-v[12])?$/.test(k))
            .map((k) => caches.delete(k))
        );
      } catch {
        /* 忽略缓存清理异常 */
      }
    })();
  }, []);
  return null;
}
