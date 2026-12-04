import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { isStoredPaymentMethod, type StoredPaymentMethod } from "@/lib/payment-methods";

export type OrderAddress = {
  firstName: string;
  lastName: string;
  phone: string;
  address1: string;
  address2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  locationType: "Business" | "Residential";
};

export type OrderItem = {
  productId: string;
  name: string;
  sku: string;
  quantity: number;
  unitPrice: number;
};

export type CustomerOrder = {
  orderNumber: string;
  email: string;
  status: string;
  paymentMethod: StoredPaymentMethod;
  paymentMethodLabel: string;
  trackingNumber: string | null;
  createdAt: string;
  items: OrderItem[];
  subtotal: number;
  shippingAddress: OrderAddress;
};

let client: NeonQueryFunction<false, false> | undefined;
let ready: Promise<void> | undefined;

function sqlClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("Order storage is not configured.");
  if (!client) client = neon(connectionString);
  return client;
}

async function ensureOrdersTable() {
  if (!ready) {
    ready = (async () => {
      await sqlClient()`
        CREATE TABLE IF NOT EXISTS customer_orders (
          order_number text PRIMARY KEY,
          email text NOT NULL,
          status text NOT NULL DEFAULT 'Order received',
          payment_method text NOT NULL DEFAULT 'not-selected',
          payment_method_label text NOT NULL DEFAULT 'Payment method',
          tracking_number text,
          items jsonb NOT NULL,
          subtotal numeric(12, 2) NOT NULL,
          shipping_address jsonb NOT NULL,
          billing_address jsonb NOT NULL,
          created_at timestamptz NOT NULL DEFAULT now()
        )
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS payment_method text NOT NULL DEFAULT 'not-selected'
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS payment_method_label text NOT NULL DEFAULT 'Payment method'
      `;
      await sqlClient()`
        UPDATE customer_orders
        SET payment_method_label = CASE payment_method
          WHEN 'card' THEN 'Credit or debit card'
          WHEN 'paypal' THEN 'PayPal'
          WHEN 'zelle' THEN 'Zelle'
          WHEN 'cash-app' THEN 'Cash App'
          WHEN 'bank-transfer' THEN 'Bank-to-Bank Transfer'
          ELSE payment_method
        END
        WHERE payment_method_label = 'Payment method'
      `;
    })().catch((error: unknown) => {
      ready = undefined;
      throw error;
    });
  }
  await ready;
}

export async function createCustomerOrder(input: {
  email: string;
  items: OrderItem[];
  subtotal: number;
  shippingAddress: OrderAddress;
  billingAddress: OrderAddress;
  paymentMethod: StoredPaymentMethod;
  paymentMethodLabel: string;
}) {
  await ensureOrdersTable();
  const orderNumber = `WS-${crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
  await sqlClient()`
    INSERT INTO customer_orders
      (order_number, email, payment_method, payment_method_label, items, subtotal, shipping_address, billing_address)
    VALUES (
      ${orderNumber}, ${input.email}, ${input.paymentMethod}, ${input.paymentMethodLabel}, ${JSON.stringify(input.items)}::jsonb,
      ${input.subtotal}, ${JSON.stringify(input.shippingAddress)}::jsonb,
      ${JSON.stringify(input.billingAddress)}::jsonb
    )
  `;
  return orderNumber;
}

export async function findCustomerOrder(orderNumber: string, email: string): Promise<CustomerOrder | null> {
  await ensureOrdersTable();
  const rows = await sqlClient()`
    SELECT order_number AS "orderNumber", email, status, payment_method AS "paymentMethod",
      payment_method_label AS "paymentMethodLabel",
      tracking_number AS "trackingNumber", created_at::text AS "createdAt",
      items, subtotal::float8 AS subtotal, shipping_address AS "shippingAddress"
    FROM customer_orders
    WHERE upper(order_number) = upper(${orderNumber})
      AND lower(email) = lower(${email})
    LIMIT 1
  `;
  const row = rows[0];
  if (!row) return null;
  if (!isStoredPaymentMethod(row.paymentMethod)) throw new Error("Stored order payment method is invalid.");
  return {
    orderNumber: String(row.orderNumber),
    email: String(row.email),
    status: String(row.status),
    paymentMethod: row.paymentMethod,
    paymentMethodLabel: String(row.paymentMethodLabel),
    trackingNumber: typeof row.trackingNumber === "string" ? row.trackingNumber : null,
    createdAt: String(row.createdAt),
    items: Array.isArray(row.items) ? row.items as OrderItem[] : [],
    subtotal: Number(row.subtotal),
    shippingAddress: row.shippingAddress as OrderAddress,
  };
}

export async function listCustomerOrders() {
  await ensureOrdersTable();
  const rows = await sqlClient()`
    SELECT order_number AS "orderNumber", email, status, payment_method AS "paymentMethod",
      payment_method_label AS "paymentMethodLabel",
      tracking_number AS "trackingNumber", created_at::text AS "createdAt",
      items, subtotal::float8 AS subtotal
    FROM customer_orders
    ORDER BY created_at DESC
    LIMIT 200
  `;
  return rows.map((row) => {
    if (!isStoredPaymentMethod(row.paymentMethod)) throw new Error("Stored order payment method is invalid.");
    return {
      orderNumber: String(row.orderNumber),
      email: String(row.email),
      status: String(row.status),
      paymentMethod: row.paymentMethod,
      paymentMethodLabel: String(row.paymentMethodLabel),
      trackingNumber: typeof row.trackingNumber === "string" ? row.trackingNumber : "",
      createdAt: String(row.createdAt),
      items: Array.isArray(row.items) ? row.items as OrderItem[] : [],
      subtotal: Number(row.subtotal),
    };
  });
}

export async function updateCustomerOrder(orderNumber: string, status: string, trackingNumber: string) {
  await ensureOrdersTable();
  const rows = await sqlClient()`
    UPDATE customer_orders
    SET status = ${status}, tracking_number = ${trackingNumber || null}
    WHERE order_number = ${orderNumber}
    RETURNING order_number
  `;
  return rows.length > 0;
}
