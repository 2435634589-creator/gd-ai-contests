// 自我销毁型 Service Worker（kill-switch）
// 用途：清除此前版本（gdc-v1）遗留、会破坏详情页 /contest/[id] 的 Service Worker。
// 机制：浏览器在每次访问站点时会自动重新检查 /sw.js；一旦安装此版本，
// 其 activate 阶段会立即注销自身（self.registration.unregister()），
// 从而彻底移除造成“详情页一直转圈”的旧缓存逻辑，且不再重新安装。
// 本站为在线应用，离线缓存收益极低，故不再保留 SW 功能。

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      // 落盘兜底：先清掉旧版（gdc-v1/gdc-v2）遗留的脏缓存，再注销自身。
      // 即使页面没能跑 SWRegister，旧缓存也不会再被服务。
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => /^gdc(-v[12])?$/.test(k)).map((k) => caches.delete(k))
      );
      await self.registration.unregister();
    })()
  );
});
