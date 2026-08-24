"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Item {
  id: string;
  name: string;
  deadline: string;
  city: string;
  online: boolean;
  category: string;
  remind: boolean;
}

const KEY = "gdc:collections";

export default function Collections() {
  const [items, setItems] = useState<Item[]>([]);

  useEffect(() => {
    const load = () => {
      try {
        setItems(JSON.parse(localStorage.getItem(KEY) || "[]"));
      } catch {
        setItems([]);
      }
    };
    load();
    window.addEventListener("gdc:collections-changed", load);
    checkReminders();
    const t = setInterval(checkReminders, 60_000);
    return () => {
      window.removeEventListener("gdc:collections-changed", load);
      clearInterval(t);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 客户端提醒检查：报名截止前 3 天内弹通知（需用户已授权）
  function checkReminders() {
    try {
      const arr: Item[] = JSON.parse(localStorage.getItem(KEY) || "[]");
      const now = Date.now();
      for (const it of arr) {
        if (!it.remind) continue;
        const dl = new Date(it.deadline + "T00:00:00+08:00").getTime();
        const diff = dl - now;
        const key = `gdc:notified:${it.id}`;
        if (diff > 0 && diff < 3 * 864e5 && !localStorage.getItem(key)) {
          localStorage.setItem(key, "1");
          if ("Notification" in window && Notification.permission === "granted") {
            new Notification("⏰ 比赛即将截止", {
              body: `「${it.name}」报名将于 ${it.deadline} 截止`,
            });
          }
        }
      }
    } catch {
      /* ignore */
    }
  }

  function remove(id: string) {
    const arr = items.filter((i) => i.id !== id);
    localStorage.setItem(KEY, JSON.stringify(arr));
    setItems(arr);
    window.dispatchEvent(new Event("gdc:collections-changed"));
  }

  if (items.length === 0) {
    return (
      <div className="text-center text-black/40 py-20">
        还没有收藏任何比赛。
        <Link href="/" className="text-emerald-700 hover:underline">
          去列表看看 →
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-2xl font-bold">我的收藏 ({items.length})</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {items.map((it) => (
          <div
            key={it.id}
            className="group relative bg-white rounded-2xl border border-black/5 p-4 flex flex-col gap-2"
          >
            {/* 整卡可点击，覆盖层链接；「移除」按钮浮于其上，避免误跳转 */}
            <Link
              href={`/contest/${it.id}`}
              aria-label={it.name}
              className="absolute inset-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            />
            <div className="font-semibold group-hover:text-emerald-700">
              {it.name}
            </div>
            <div className="text-xs text-black/50">
              {it.online ? "线上" : it.city} · 截止 {it.deadline}
              {it.remind && " · 🔔提醒中"}
            </div>
            <button
              onClick={() => remove(it.id)}
              className="relative z-10 self-start text-xs text-black/40 hover:text-red-500"
            >
              移除
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
