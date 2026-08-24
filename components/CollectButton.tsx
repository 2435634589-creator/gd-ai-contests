"use client";

import { useEffect, useState } from "react";

const KEY = "gdc:collections";

export interface CollectedItem {
  id: string;
  name: string;
  deadline: string;
  city: string;
  online: boolean;
  category: string;
  remind: boolean;
}

function read(): CollectedItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export default function CollectButton({
  id,
  name,
  deadline,
  city,
  online,
  category,
  compact,
}: {
  id: string;
  name: string;
  deadline: string;
  city: string;
  online: boolean;
  category: string;
  compact?: boolean;
}) {
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(read().some((i) => i.id === id));
  }, [id]);

  function toggle() {
    const cur = read();
    const exists = cur.some((i) => i.id === id);
    const next = exists
      ? cur.filter((i) => i.id !== id)
      : [
          ...cur,
          { id, name, deadline, city, online, category, remind: false },
        ];
    localStorage.setItem(KEY, JSON.stringify(next));
    setOn(!exists);
    window.dispatchEvent(new Event("gdc:collections-changed"));
  }

  return (
    <button
      onClick={toggle}
      aria-label={on ? "取消收藏" : "收藏"}
      title={on ? "取消收藏" : "收藏"}
      className={`shrink-0 rounded-full border transition flex items-center justify-center ${
        on
          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
          : "border-black/15 text-black/40 hover:text-emerald-700 hover:border-emerald-400"
      } ${compact ? "w-8 h-8 text-base" : "px-3 py-1.5 text-sm"}`}
    >
      {on ? "★" : "☆"}
    </button>
  );
}
