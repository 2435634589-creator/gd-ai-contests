import { createClient } from "@libsql/client";

async function main() {
  const url = process.env.TURSO_URL;
  if (!url) {
    throw new Error("TURSO_URL is required");
  }
  const client = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });

  const totalRs = await client.execute("SELECT COUNT(*) AS c FROM competitions");
  const total = Number(totalRs.rows[0]?.c ?? 0);
  if (total < 10) {
    throw new Error(`[validate] suspicious row count: ${total} (<10)`);
  }

  const emptyRs = await client.execute(
    "SELECT COUNT(*) AS c FROM competitions WHERE source_url IS NULL OR source_url = ''"
  );
  const emptyCount = Number(emptyRs.rows[0]?.c ?? 0);
  if (emptyCount > 0) {
    throw new Error(`[validate] ${emptyCount} competitions have empty source_url`);
  }

  const dupRs = await client.execute(
    `SELECT source_url, COUNT(*) AS c FROM competitions
     WHERE source_url IS NOT NULL AND source_url != ''
     GROUP BY source_url HAVING COUNT(*) > 1
     LIMIT 20`
  );
  if (dupRs.rows.length > 0) {
    const sample = dupRs.rows
      .map((r) => `${r.source_url} (${r.c})`)
      .join(", ");
    throw new Error(`[validate] duplicate source_url found: ${sample}`);
  }

  // eslint-disable-next-line no-console
  console.log(`[validate] OK: ${total} rows, ${emptyCount} empty urls, 0 duplicates`);
  client.close();
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});