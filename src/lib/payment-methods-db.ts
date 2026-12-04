import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { DEFAULT_PAYMENT_METHODS, parsePaymentMethods, type StorePaymentMethod } from "@/lib/payment-methods";

let client: NeonQueryFunction<false, false> | undefined;
let tableReady: Promise<void> | undefined;

function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Payment method storage is not configured.");
  if (!client) client = neon(connectionString);
  return client;
}

async function ensureTable() {
  if (!tableReady) {
    tableReady = getSql()`
      CREATE TABLE IF NOT EXISTS store_payment_method_config (
        config_key text PRIMARY KEY,
        methods jsonb NOT NULL,
        updated_at timestamptz NOT NULL DEFAULT now()
      )
    `.then(() => undefined).catch((error: unknown) => {
      tableReady = undefined;
      throw error;
    });
  }
  await tableReady;
}

export async function readPaymentMethods(): Promise<StorePaymentMethod[]> {
  if (!process.env.DATABASE_URL) return DEFAULT_PAYMENT_METHODS;
  const sql = getSql();
  await ensureTable();
  const rows = await sql`
    SELECT methods
    FROM store_payment_method_config
    WHERE config_key = 'checkout'
    LIMIT 1
  `;
  const methods = rows[0] ? parsePaymentMethods(rows[0].methods) : DEFAULT_PAYMENT_METHODS;
  return methods.map((method) =>
    method.value === "bank-transfer" && method.label === "Bank-to-bank transfer"
      ? { ...method, label: "Bank-to-Bank Transfer" }
      : method,
  );
}

export async function savePaymentMethods(methods: StorePaymentMethod[]) {
  const sql = getSql();
  await ensureTable();
  await sql`
    INSERT INTO store_payment_method_config (config_key, methods)
    VALUES ('checkout', ${JSON.stringify(methods)}::jsonb)
    ON CONFLICT (config_key) DO UPDATE SET
      methods = EXCLUDED.methods,
      updated_at = now()
  `;
}
