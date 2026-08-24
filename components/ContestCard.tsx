import Link from "next/link";
import type { Contest } from "@/lib/types";
import StatusBadge from "./StatusBadge";
import CollectButton from "./CollectButton";
import { isRealSource } from "@/lib/source";

export default function ContestCard({ c }: { c: Contest }) {
  const real = isRealSource(c);
  return (
    <div className="group relative bg-white rounded-2xl border border-black/5 p-4 hover:shadow-md transition flex flex-col gap-2">
      {/* 整卡可点击：stretched-link 覆盖层。
         只有右上角的「收藏」按钮用 relative z-10 浮在覆盖层之上，
         既保证整卡可跳转，又避免 <button> 嵌套进 <a> 的非法 HTML 结构，
         且点击收藏不会误触发跳转。 */}
      <Link
        href={`/contest/${c.id}`}
        aria-label={c.name}
        className="absolute inset-0 rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
      />

      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-2xl">{c.cover}</div>
        {/* 收藏按钮必须位于覆盖层之上，否则点击它也会跳转到详情页 */}
        <div className="relative z-10 shrink-0">
          <CollectButton
            id={c.id}
            name={c.name}
            deadline={c.registerDeadline}
            city={c.city}
            online={c.online}
            category={c.category}
            compact
          />
        </div>
      </div>

      <div className="font-semibold leading-snug group-hover:text-emerald-700">
        {c.name}
      </div>
      <div className="text-xs text-black/50">{c.organizer}</div>
      <div className="flex flex-wrap gap-1.5 mt-1">
        <StatusBadge status={c.status} />
        {c.isVibeCoding && (
          <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium">
            Vibe Coding
          </span>
        )}
        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-black/60">
          {c.category}
        </span>
        <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 text-black/60">
          {c.online ? "线上" : c.city}
        </span>
        {real ? (
          <span
            className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-medium"
            title={c.sourceSite}
          >
            真实来源
          </span>
        ) : (
          <span
            className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 font-medium"
            title="演示/示例数据，无官方来源链接"
          >
            演示数据
          </span>
        )}
      </div>
      <div className="mt-auto pt-2 text-xs text-black/60 flex items-center justify-between">
        <span>
          报名截止{" "}
          <b className="text-black/80">{c.registerDeadline || "—"}</b>
        </span>
        <span className="text-black/40">{c.level}</span>
      </div>
    </div>
  );
}
