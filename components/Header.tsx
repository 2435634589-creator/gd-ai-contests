import Link from "next/link";

export default function Header() {
  return (
    <header className="w-full border-b border-black/5 bg-white/80 backdrop-blur sticky top-0 z-20">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span className="text-xl">🛰️</span>
          <span>全国 AI 赛事雷达</span>
          <span className="ml-1 text-xs font-normal text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
            Vibe Coding
          </span>
        </Link>
        <nav className="flex items-center gap-4 text-sm text-black/60">
          <Link href="/" className="hover:text-emerald-700">
            比赛
          </Link>
          <Link href="/collections" className="hover:text-emerald-700">
            收藏
          </Link>
          <Link href="/submit" className="hover:text-emerald-700">
            投稿
          </Link>
        </nav>
      </div>
    </header>
  );
}
