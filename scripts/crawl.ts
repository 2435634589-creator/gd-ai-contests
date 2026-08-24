import { runCrawl } from "../lib/crawl";

async function main() {
  // eslint-disable-next-line no-console
  console.log("[crawl] start ...");
  const res = await runCrawl();
  // eslint-disable-next-line no-console
  console.log("[crawl] done:", res);
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});
