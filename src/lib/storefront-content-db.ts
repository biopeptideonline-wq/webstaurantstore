import {
  neon,
  type NeonQueryFunction,
} from "@neondatabase/serverless";
import type { StorefrontPageContent } from "./storefront-content-types";

let client: NeonQueryFunction<false, false> | undefined;
let schemaReady: Promise<void> | undefined;

function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "Database is not configured. Set DATABASE_URL in your local .env file.",
    );
  }
  if (!client) client = neon(connectionString);
  return client;
}

async function ensureContentTable(sql: NeonQueryFunction<false, false>) {
  if (!schemaReady) {
    schemaReady = sql`
      CREATE TABLE IF NOT EXISTS storefront_page_content (
        page_key text PRIMARY KEY,
        content jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `.then(() => undefined).catch((error) => {
      schemaReady = undefined;
      throw error;
    });
  }
  await schemaReady;
}

export async function readStorefrontPageContent(pageKey: string) {
  const sql = getSql();
  await ensureContentTable(sql);
  const rows = await sql`
    SELECT content
    FROM storefront_page_content
    WHERE page_key = ${pageKey}
    LIMIT 1
  `;
  return (rows[0]?.content as StorefrontPageContent | undefined) ?? null;
}

export async function saveStorefrontPageContent(
  pageKey: string,
  content: StorefrontPageContent,
) {
  const sql = getSql();
  await ensureContentTable(sql);
  await sql`
    INSERT INTO storefront_page_content (page_key, content)
    VALUES (${pageKey}, ${JSON.stringify(content)}::jsonb)
    ON CONFLICT (page_key) DO UPDATE
    SET content = EXCLUDED.content, updated_at = now()
  `;
}
