import { getContest, getContests } from "@/lib/db";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import StatusBadge from "@/components/StatusBadge";
import CollectButton from "@/components/CollectButton";
import RemindButton from "@/components/RemindButton";
import { isRealSource } from "@/lib/source";
import { SITE_URL } from "@/lib/site";

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const c = await getContest(id);
  const title = c ? `${c.name} · 全国 AI 赛事雷达` : "比赛详情";
  return {
    title,
    description: c?.description,
    alternates: {
      canonical: `/contest/${id}`,
    },
    openGraph: {
      title,
      description: c?.description,
      url: `${SITE_URL}/contest/${id}`,
      type: "article",
    },
    twitter: {
      title,
      description: c?.description,
    },
  };
}

export default async function Detail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const c = await getContest(id);
  if (!c) notFound();

  const related = (await getContests({ cat: c.category }))
    .filter((x) => x.id !== c.id)
    .slice(0, 3);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Event",
    name: c.name,
    description: c.description,
    url: `${SITE_URL}/contest/${c.id}`,
    startDate: c.eventStart || undefined,
    endDate: c.eventEnd || undefined,
    location: c.online
      ? {
          "@type": "VirtualLocation",
          url: c.sourceUrl || undefined,
        }
      : {
          "@type": "Place",
          name: c.city || c.venue || undefined,
        },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="flex flex-col gap-5 max-w-3xl mx-auto">
      <Link
        href="/"
        className="text-sm text-black/50 hover:text-emerald-700"
      >
        ← 返回列表
      </Link>

      <div className="bg-white rounded-2xl border border-black/5 p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{c.cover}</span>
            <div>
              <h1 className="text-xl font-bold leading-snug">{c.name}</h1>
              <div className="text-sm text-black/50 mt-1">
                {c.organizer} · 来源：{c.sourceSite}
              </div>
            </div>
          </div>
          <CollectButton
            id={c.id}
            name={c.name}
            deadline={c.registerDeadline}
            city={c.city}
            online={c.online}
            category={c.category}
          />
        </div>

        <div className="flex flex-wrap gap-2">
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
            {c.level}
          </span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <Field label="报名截止" value={c.registerDeadline} />
          <Field
            label="比赛时间"
            value={`${c.eventStart} ~ ${c.eventEnd}`}
          />
          <Field
            label="地点"
            value={c.online ? "线上" : `${c.city} · ${c.venue}`}
          />
          <Field label="参赛要求" value={c.requirements} />
          <Field label="奖项设置" value={c.awards} full />
        </dl>

        {c.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {c.tags.map((t) => (
              <span
                key={t}
                className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700"
              >
                #{t}
              </span>
            ))}
          </div>
        )}

        <div>
          <div className="text-sm font-semibold mb-1">比赛简介</div>
          <p className="text-sm text-black/70 leading-relaxed">
            {c.description}
          </p>
        </div>

        <RemindButton id={c.id} name={c.name} deadline={c.registerDeadline} />

        {isRealSource(c) && (
          <a
            href={c.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="text-sm text-emerald-700 hover:underline"
          >
            查看官方来源 ↗
          </a>
        )}
        {!isRealSource(c) && (
          <div className="text-sm text-black/40">
            演示数据，无官方来源链接
          </div>
        )}
      </div>

      {related.length > 0 && (
        <div>
          <h2 className="text-base font-semibold mb-2">同类比赛</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {related.map((r) => (
              <Link
                key={r.id}
                href={`/contest/${r.id}`}
                className="bg-white rounded-xl border border-black/5 p-3 hover:shadow-md transition"
              >
                <div className="text-sm font-medium leading-snug">
                  {r.cover} {r.name}
                </div>
                <div className="text-xs text-black/50 mt-1">
                  {r.registerDeadline} 截止
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
      </div>
    </>
  );
}

function Field({
  label,
  value,
  full,
}: {
  label: string;
  value: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <dt className="text-xs text-black/40">{label}</dt>
      <dd className="mt-0.5 text-black/80">{value || "—"}</dd>
    </div>
  );
}
