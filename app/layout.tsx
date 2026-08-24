import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import Header from "@/components/Header";
import SWRegister from "@/components/SWRegister";
import {
  SITE_URL,
  SITE_NAME,
  SITE_DESCRIPTION,
} from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} · Vibe Coding`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  manifest: "/manifest.webmanifest",
  applicationName: SITE_NAME,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} · Vibe Coding`,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} · Vibe Coding`,
    description: SITE_DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "AI赛事雷达",
  },
};

export const viewport: Viewport = {
  themeColor: "#0f6e56",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-full flex flex-col bg-[#f7f8fa] text-[#1a1a1a]">
        <Header />
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-6">
          {children}
        </main>
        <footer className="w-full border-t border-black/5 py-6 text-center text-sm text-black/40">
          <div className="mb-2">
            全国 AI 赛事雷达 · 数据每日自动更新 · 赛事信息以官方来源为准
          </div>
          <div className="flex justify-center gap-4">
            <Link href="/privacy" className="hover:text-emerald-700">
              隐私政策
            </Link>
            <Link href="/disclaimer" className="hover:text-emerald-700">
              免责声明
            </Link>
          </div>
        </footer>
        <SWRegister />
      </body>
    </html>
  );
}
