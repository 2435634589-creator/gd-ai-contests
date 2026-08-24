import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: `隐私政策 · ${SITE_NAME}`,
  description: `${SITE_NAME} 的隐私政策说明。`,
};

export default function PrivacyPage() {
  return (
    <article className="max-w-3xl mx-auto flex flex-col gap-4">
      <h1 className="text-2xl font-bold">隐私政策</h1>
      <p className="text-sm text-black/50">最后更新：2026-08-24</p>

      <Section title="1. 我们收集哪些信息">
        <p>
          本站目前是纯前端展示 + 服务端读取赛事数据库的网站。除浏览器本地存储外，我们不会主动收集你的姓名、手机号、邮箱等个人身份信息。
        </p>
      </Section>

      <Section title="2. 浏览器本地存储">
        <p>
          「收藏」和「提醒」功能使用浏览器 localStorage 保存你选择的比赛 ID、名称和截止时间。这些数据仅保存在你自己的设备上，不会上传到我们的服务器。
        </p>
      </Section>

      <Section title="3. 日志与统计分析">
        <p>
          托管平台（如 Vercel）和第三方统计/广告服务（如 Google AdSense）可能会自动记录访问日志、IP、浏览器类型、设备信息等，以保障服务和展示广告。具体处理方式以相应服务商的隐私政策为准。
        </p>
      </Section>

      <Section title="4. Cookie 与第三方服务">
        <p>
          本站未来可能接入 Google AdSense 等第三方服务，它们可能使用 Cookie 或类似技术来提供个性化广告。你可以通过浏览器设置管理或清除 Cookie。
        </p>
      </Section>

      <Section title="5. 数据安全">
        <p>
          我们会采用合理的技术和管理措施保护网站与数据库安全，但互联网传输无法保证绝对安全，请你妥善保管个人设备与浏览器数据。
        </p>
      </Section>

      <Section title="6. 政策更新">
        <p>
          我们可能根据功能变化或法律法规要求更新本政策。更新后会在本页面展示新的生效日期。
        </p>
      </Section>

      <Section title="7. 联系我们">
        <p>
          如对本隐私政策有任何疑问，可通过网站首页展示的开源仓库或提交页反馈。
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