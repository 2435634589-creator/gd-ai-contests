"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

export default function Filters({
  categories,
  provinces,
  vibeCount,
}: {
  categories: string[];
  provinces: string[];
  vibeCount: number;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(sp.get("q") || "");

  function setParam(key: string, value: string | null) {
    const params = new URLSearchParams(sp.toString());
    if (!value) params.delete(key);
    else params.set(key, value);
    startTransition(() => router.push(`${pathname}?${params.toString()}`));
  }

  // 搜索框防抖
  useEffect(() => {
    const t = setTimeout(() => {
      if ((sp.get("q") || "") !== q) setParam("q", q || null);
    }, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  // 其它筛选变化时，保持搜索词同步
  useEffect(() => {
    setQ(sp.get("q") || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const cat = sp.get("cat") || "";
  const province = sp.get("province") || "";
  const mode = sp.get("mode") || "all";
  const vibe = sp.get("vibe") || "";
  const sort = sp.get("sort") || "deadline";

  return (
    <div className="bg-white rounded-2xl border border-black/5 p-4 flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="搜索比赛名称 / 举办方 / 关键词"
          className="flex-1 px-3 py-2 rounded-xl border border-black/10 text-sm focus:outline-none focus:border-emerald-500"
        />
        <select
          value={sort}
          onChange={(e) => setParam("sort", e.target.value)}
          className="px-3 py-2 rounded-xl border border-black/10 text-sm bg-white"
        >
          <option value="deadline">按报名截止</option>
          <option value="recent">按最新收录</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs text-black/40 mr-1">类型</span>
        <Chip active={!cat} onClick={() => setParam("cat", null)}>
          全部
        </Chip>
        {categories.map((c) => (
          <Chip
            key={c}
            active={cat === c}
            onClick={() => setParam("cat", cat === c ? null : c)}
          >
            {c}
          </Chip>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs text-black/40 mr-1">省份</span>
        <Chip active={!province} onClick={() => setParam("province", null)}>
          不限
        </Chip>
        {provinces.map((p) => (
          <Chip
            key={p}
            active={province === p}
            onClick={() => setParam("province", province === p ? null : p)}
          >
            {p}
          </Chip>
        ))}
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <span className="text-xs text-black/40 mr-1">形式</span>
        <Chip active={mode === "all"} onClick={() => setParam("mode", null)}>
          不限
        </Chip>
        <Chip
          active={mode === "offline"}
          onClick={() => setParam("mode", mode === "offline" ? null : "offline")}
        >
          线下
        </Chip>
        <Chip
          active={mode === "online"}
          onClick={() => setParam("mode", mode === "online" ? null : "online")}
        >
          线上可参加
        </Chip>
      </div>

      <div className="flex items-center justify-between">
        <button
          onClick={() => setParam("vibe", vibe ? null : "1")}
          className={`text-sm px-3 py-1.5 rounded-full border transition ${
            vibe
              ? "border-emerald-600 bg-emerald-50 text-emerald-700"
              : "border-black/15 text-black/50 hover:border-emerald-400"
          }`}
        >
          ⚡ 只看 Vibe Coding {vibeCount ? `(${vibeCount})` : ""}
        </button>
        <button
          onClick={() => router.push(pathname)}
          className="text-sm text-black/40 hover:text-black/70"
        >
          重置筛选
        </button>
      </div>
      {pending && <div className="text-xs text-black/30">更新中…</div>}
    </div>
  );
}

function Chip({
  active,
  onClick,
  children,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`text-sm px-3 py-1 rounded-full border transition ${
        active
          ? "border-emerald-600 bg-emerald-50 text-emerald-700"
          : "border-black/10 text-black/60 hover:border-emerald-400"
      }`}
    >
      {children}
    </button>
  );
}
