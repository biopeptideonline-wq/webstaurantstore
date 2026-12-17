import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { isStoredPaymentMethod, type StoredPaymentMethod } from "@/lib/payment-methods";
import {
  isShippingMethod,
  isTaxPriceMode,
  type CheckoutTotals,
  type ShippingMethod,
  type TaxPriceMode,
} from "@/lib/checkout-pricing";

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
  paymentReceived: boolean;
  shippingMethod: ShippingMethod;
  shippingCost: number;
  taxRatePercent: number;
  taxPriceMode: TaxPriceMode;
  taxAmount: number;
  total: number;
  pricingCalculated: boolean;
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
          payment_received boolean NOT NULL DEFAULT false,
          shipping_method text NOT NULL DEFAULT 'standard',
          shipping_cost numeric(12, 2) NOT NULL DEFAULT 0,
          tax_rate_percent numeric(5, 2) NOT NULL DEFAULT 0,
          tax_price_mode text NOT NULL DEFAULT 'excluded',
          tax_amount numeric(12, 2) NOT NULL DEFAULT 0,
          total numeric(12, 2) NOT NULL DEFAULT 0,
          pricing_calculated boolean NOT NULL DEFAULT false,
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
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS payment_received boolean NOT NULL DEFAULT false
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS shipping_method text NOT NULL DEFAULT 'standard'
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS shipping_cost numeric(12, 2) NOT NULL DEFAULT 0
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS tax_rate_percent numeric(5, 2) NOT NULL DEFAULT 0
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS tax_price_mode text NOT NULL DEFAULT 'excluded'
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS tax_amount numeric(12, 2) NOT NULL DEFAULT 0
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS total numeric(12, 2) NOT NULL DEFAULT 0
      `;
      await sqlClient()`
        ALTER TABLE customer_orders
        ADD COLUMN IF NOT EXISTS pricing_calculated boolean NOT NULL DEFAULT false
      `;
      await sqlClient()`
        UPDATE customer_orders
        SET total = subtotal + shipping_cost + tax_amount
        WHERE total = 0 AND subtotal + shipping_cost + tax_amount > 0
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
  totals: CheckoutTotals;
  shippingAddress: OrderAddress;
  billingAddress: OrderAddress;
  paymentMethod: StoredPaymentMethod;
  paymentMethodLabel: string;
}) {
  await ensureOrdersTable();
  const orderNumber = `WS-${crypto.randomUUID().replaceAll("-", "").slice(0, 10).toUpperCase()}`;
  await sqlClient()`
    INSERT INTO customer_orders
      (order_number, email, payment_method, payment_method_label, items, subtotal, shipping_method, shipping_cost,
       tax_rate_percent, tax_price_mode, tax_amount, total, pricing_calculated, shipping_address, billing_address)
    VALUES (
      ${orderNumber}, ${input.email}, ${input.paymentMethod}, ${input.paymentMethodLabel}, ${JSON.stringify(input.items)}::jsonb,
      ${input.totals.subtotal}, ${input.totals.shippingMethod}, ${input.totals.shippingCost},
      ${input.totals.taxRatePercent}, ${input.totals.taxPriceMode}, ${input.totals.taxAmount}, ${input.totals.total},
      true,
      ${JSON.stringify(input.shippingAddress)}::jsonb,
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
      payment_received AS "paymentReceived",
      shipping_method AS "shippingMethod", shipping_cost::float8 AS "shippingCost",
      tax_rate_percent::float8 AS "taxRatePercent", tax_price_mode AS "taxPriceMode",
      tax_amount::float8 AS "taxAmount", total::float8 AS total, pricing_calculated AS "pricingCalculated",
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
  if (!isShippingMethod(row.shippingMethod) || !isTaxPriceMode(row.taxPriceMode)) {
    throw new Error("Stored order pricing settings are invalid.");
  }
  return {
    orderNumber: String(row.orderNumber),
    email: String(row.email),
    status: String(row.status),
    paymentMethod: row.paymentMethod,
    paymentMethodLabel: String(row.paymentMethodLabel),
    paymentReceived: row.paymentReceived === true,
    shippingMethod: row.shippingMethod,
    shippingCost: Number(row.shippingCost),
    taxRatePercent: Number(row.taxRatePercent),
    taxPriceMode: row.taxPriceMode,
    taxAmount: Number(row.taxAmount),
    total: Number(row.total),
    pricingCalculated: row.pricingCalculated === true,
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
      payment_received AS "paymentReceived",
      shipping_method AS "shippingMethod", shipping_cost::float8 AS "shippingCost",
      tax_rate_percent::float8 AS "taxRatePercent", tax_price_mode AS "taxPriceMode",
      tax_amount::float8 AS "taxAmount", total::float8 AS total, pricing_calculated AS "pricingCalculated",
      tracking_number AS "trackingNumber", created_at::text AS "createdAt",
      items, subtotal::float8 AS subtotal, shipping_address AS "shippingAddress"
    FROM customer_orders
    ORDER BY created_at DESC
    LIMIT 200
  `;
  return rows.map((row) => {
    if (!isStoredPaymentMethod(row.paymentMethod)) throw new Error("Stored order payment method is invalid.");
    if (!isShippingMethod(row.shippingMethod) || !isTaxPriceMode(row.taxPriceMode)) {
      throw new Error("Stored order pricing settings are invalid.");
    }
    return {
      orderNumber: String(row.orderNumber),
      email: String(row.email),
      status: String(row.status),
      paymentMethod: row.paymentMethod,
      paymentMethodLabel: String(row.paymentMethodLabel),
      paymentReceived: row.paymentReceived === true,
      shippingMethod: row.shippingMethod,
      shippingCost: Number(row.shippingCost),
      taxRatePercent: Number(row.taxRatePercent),
      taxPriceMode: row.taxPriceMode,
      taxAmount: Number(row.taxAmount),
      total: Number(row.total),
      pricingCalculated: row.pricingCalculated === true,
      trackingNumber: typeof row.trackingNumber === "string" ? row.trackingNumber : "",
      createdAt: String(row.createdAt),
      items: Array.isArray(row.items) ? row.items as OrderItem[] : [],
      subtotal: Number(row.subtotal),
      shippingAddress: row.shippingAddress as OrderAddress,
    };
  });
}

export async function updateCustomerOrder(orderNumber: string, status: string, trackingNumber: string, paymentReceived: boolean) {
  await ensureOrdersTable();
  const rows = await sqlClient()`
    UPDATE customer_orders
    SET status = ${status}, tracking_number = ${trackingNumber || null}, payment_received = ${paymentReceived}
    WHERE order_number = ${orderNumber}
    RETURNING order_number
  `;
  return rows.length > 0;
}
