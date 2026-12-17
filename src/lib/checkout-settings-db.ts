import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import {
  DEFAULT_CHECKOUT_SETTINGS,
  parseCheckoutSettings,
  type CheckoutSettings,
} from "@/lib/checkout-pricing";

let client: NeonQueryFunction<false, false> | undefined;
let tableReady: Promise<void> | undefined;

export type SavedCheckoutSettings = {
  settings: CheckoutSettings;
  configured: boolean;
};

function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Checkout settings storage is not configured.");
  if (!client) client = neon(connectionString);
  return client;
}

async function ensureTable() {
  if (!tableReady) {
    tableReady = getSql()`
      CREATE TABLE IF NOT EXISTS store_checkout_settings (
        config_key text PRIMARY KEY,
        settings jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `.then(() => undefined).catch((error: unknown) => {
      tableReady = undefined;
      throw error;
    });
  }
  await tableReady;
}

export async function readCheckoutSettings(): Promise<SavedCheckoutSettings> {
  if (!process.env.DATABASE_URL) return { settings: DEFAULT_CHECKOUT_SETTINGS, configured: false };
  const sql = getSql();
  await ensureTable();
  const rows = await sql`
    SELECT settings
    FROM store_checkout_settings
    WHERE config_key = 'checkout'
    LIMIT 1
  `;
  return rows[0]
    ? { settings: parseCheckoutSettings(rows[0].settings), configured: true }
    : { settings: DEFAULT_CHECKOUT_SETTINGS, configured: false };
}

export async function saveCheckoutSettings(settings: CheckoutSettings) {
  const sql = getSql();
  await ensureTable();
  await sql`
    INSERT INTO store_checkout_settings (config_key, settings)
    VALUES ('checkout', ${JSON.stringify(settings)}::jsonb)
    ON CONFLICT (config_key) DO UPDATE SET
      settings = EXCLUDED.settings,
      updated_at = now()
  `;
}
