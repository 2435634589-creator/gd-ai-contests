import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `免责声明 · ${SITE_NAME}`,
  description: `${SITE_NAME} 的免责声明。`,
};

export default function DisclaimerPage() {
  return (
    <article className="max-w-3xl mx-auto flex flex-col gap-4">
      <h1 className="text-2xl font-bold">免责声明</h1>
      <p className="text-sm text-black/50">最后更新：2026-08-24</p>

      <Section title="1. 信息来源">
        <p>
          本站聚合的赛事信息来自公开网络渠道（包括但不限于 CompeteHub、Devpost、阿里云天池及人工核验的官方页面），并每日自动更新。我们尽力保证信息及时准确，但无法保证所有字段 100% 无误。
        </p>
      </Section>

      <Section title="2. 以官方信息为准">
        <p>
          所有赛事的报名时间、参赛要求、奖项设置、举办地点等请以赛事主办方官方发布为准。因信息滞后或源站变更造成的损失，本站不承担责任。
        </p>
      </Section>

      <Section title="3. 外部链接">
        <p>
          本站详情页会提供官方来源链接。外部网站的内容、隐私政策和服务由第三方负责，访问前请自行判断。
        </p>
      </Section>

      <Section title="4. 自动化采集">
        <p>
          每日采集基于公开接口和公开页面，若你是赛事主办方并希望停止收录、修改信息或删除条目，请联系我们，我们会在核实后尽快处理。
        </p>
      </Section>

      <Section title="5. 非投资/非官方建议">
        <p>
          本站仅作信息聚合参考，不构成任何参赛、投资或决策建议。是否报名、是否参加请自行判断。
        </p>
      </Section>
    </article>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="bg-white rounded-2xl border border-black/5 p-5">
      <h2 className="text-base font-semibold mb-2">{title}</h2>
      <div className="text-sm text-black/70 leading-relaxed">{children}</div>
    </section>
  );
}