import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import defaultsJson from "./policy-defaults.json";

export const POLICY_IDS = [
  "terms-of-use",
  "privacy-policy",
  "returns-policy",
  "payment-methods",
  "refund-credit",
  "shipping-policy",
] as const;

export type PolicyId = (typeof POLICY_IDS)[number];
export type StorePolicy = {
  id: PolicyId;
  title: string;
  updatedAt: string;
  content: string;
};

const defaults = defaultsJson as Record<PolicyId, Omit<StorePolicy, "id">>;
let client: NeonQueryFunction<false, false> | undefined;
let tableReady: Promise<void> | undefined;

function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("Database is not configured. Set DATABASE_URL in your local .env file.");
  }
  if (!client) client = neon(connectionString);
  return client;
}

async function ensureTable() {
  if (!tableReady) {
    const sql = getSql();
    tableReady = sql`
      CREATE TABLE IF NOT EXISTS store_policies (
        policy_id text PRIMARY KEY,
        title text NOT NULL,
        updated_label text NOT NULL DEFAULT '',
        content text NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `.then(() => undefined).catch((error: unknown) => {
      tableReady = undefined;
      throw error;
    });
  }
  await tableReady;
}

export async function readStorePolicies(): Promise<StorePolicy[]> {
  const sql = getSql();
  await ensureTable();
  const rows = await sql`
    SELECT policy_id AS id, title, updated_label AS "updatedAt", content
    FROM store_policies
  `;
  const stored = new Map(rows.map((row) => [String(row.id), row]));
  return POLICY_IDS.map((id) => {
    const row = stored.get(id);
    const base = defaults[id];
    return row
      ? { id, title: String(row.title), updatedAt: String(row.updatedAt), content: String(row.content) }
      : { id, ...base };
  });
}

export async function readStorePolicy(id: PolicyId) {
  const sql = getSql();
  await ensureTable();
  const rows = await sql`
    SELECT title, updated_label AS "updatedAt", content
    FROM store_policies
    WHERE policy_id = ${id}
    LIMIT 1
  `;
  const row = rows[0];
  return row
    ? { id, title: String(row.title), updatedAt: String(row.updatedAt), content: String(row.content) }
    : { id, ...defaults[id] };
}

export async function saveStorePolicy(policy: StorePolicy) {
  const sql = getSql();
  await ensureTable();
  await sql`
    INSERT INTO store_policies (policy_id, title, updated_label, content)
    VALUES (${policy.id}, ${policy.title}, ${policy.updatedAt}, ${policy.content})
    ON CONFLICT (policy_id) DO UPDATE SET
      title = EXCLUDED.title,
      updated_label = EXCLUDED.updated_label,
      content = EXCLUDED.content,
      updated_at = now()
  `;
}
