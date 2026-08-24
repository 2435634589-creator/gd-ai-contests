import { createClient } from "@libsql/client";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

async function main() {
  const url = process.env.TURSO_URL;
  if (!url) {
    throw new Error("TURSO_URL is required");
  }
  const client = createClient({
    url,
    authToken: process.env.TURSO_AUTH_TOKEN,
  });

  const rs = await client.execute("SELECT * FROM competitions");
  const data = rs.rows.map((r) =>
    Object.fromEntries(rs.columns.map((col, i) => [col, r[i]]))
  );

  const date = new Date().toISOString().slice(0, 10);
  const dir = path.join(process.cwd(), "backup");
  await mkdir(dir, { recursive: true });
  const file = path.join(dir, `competitions-${date}.json`);
  await writeFile(file, JSON.stringify(data, null, 2));

  // eslint-disable-next-line no-console
  console.log(`[backup] wrote ${data.length} rows to ${file}`);
  client.close();
}

main().catch((e) => {
  // eslint-disable-next-line no-console
  console.error(e);
  process.exit(1);
});