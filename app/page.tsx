import { getContests, getFacets, type ContestFilters } from "@/lib/db";
import Filters from "@/components/Filters";
import ContestCard from "@/components/ContestCard";
import { SITE_NAME, SITE_URL, SITE_DESCRIPTION } from "@/lib/site";

export const revalidate = 60;

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const get = (k: string) =>
    typeof sp[k] === "string" ? (sp[k] as string) : undefined;

  const filters: ContestFilters = {
    q: get("q"),
    cat: get("cat"),
    province: get("province"),
    mode: (get("mode") as ContestFilters["mode"]) || "all",
    vibe: get("vibe") === "1",
    sort: (get("sort") as ContestFilters["sort"]) || "deadline",
  };

  const list = await getContests(filters);
  const facets = await getFacets();
  const vibeCount = (await getContests({ vibe: true })).length;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="flex flex-col gap-5">
      <section>
        <h1 className="text-2xl font-bold">全国 AI 赛事雷达</h1>
        <p className="text-sm text-black/50 mt-1">
          聚合全国 AI 与 Vibe Coding 比赛，每日自动更新。当前匹配{" "}
          <b className="text-emerald-700">{list.length}</b> 场。
        </p>
      </section>

      <Filters
        categories={facets.categories}
        provinces={facets.provinces}
        vibeCount={vibeCount}
      />

      {list.length === 0 ? (
        <div className="text-center text-black/40 py-20">
          没有匹配的比赛，换个筛选条件试试。
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {list.map((c) => (
            <ContestCard key={c.id} c={c} />
          ))}
        </div>
      )}
      </div>
    </>
  );
}
