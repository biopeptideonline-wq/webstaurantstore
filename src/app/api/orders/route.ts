import { NextResponse } from "next/server";
import { calculateCheckoutTotals, isShippingMethod } from "@/lib/checkout-pricing";
import { readCheckoutSettings } from "@/lib/checkout-settings-db";
import { findActivePaymentMethod } from "@/lib/payment-methods";
import { readPaymentMethods } from "@/lib/payment-methods-db";
import { readStorefrontCatalog } from "@/lib/storefront-data";
import { createCustomerOrder, findCustomerOrder, type OrderAddress, type OrderItem } from "@/lib/orders-db";
import { sendZohoOrderEmails } from "@/lib/zoho-order-email";

type Body = Record<string, unknown>;

function isRecord(value: unknown): value is Body {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readAddress(value: unknown, field: string): OrderAddress {
  if (!isRecord(value)) throw new Error(`${field} address is required.`);
  const text = (key: string, required = true) => {
    const item = value[key];
    if (typeof item !== "string" || (required && !item.trim())) {
      throw new Error(`${field} address: ${key} is required.`);
    }
    return item.trim();
  };
  const locationType = value.locationType;
  if (locationType !== "Business" && locationType !== "Residential") {
    throw new Error(`${field} address type must be Business or Residential.`);
  }
  return {
    firstName: text("firstName"),
    lastName: text("lastName"),
    phone: text("phone"),
    address1: text("address1"),
    address2: text("address2", false),
    city: text("city"),
    state: text("state"),
    postalCode: text("postalCode"),
    country: text("country"),
    locationType,
  };
}

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    if (!isRecord(body)) throw new Error("Invalid checkout details.");
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
    const selectedMethod = findActivePaymentMethod(body.paymentMethod, await readPaymentMethods());
    if (!selectedMethod) throw new Error("Choose an available preferred payment method.");
    if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 100) {
      throw new Error("Your cart is empty or contains too many items.");
    }

    const requested = new Map<string, number>();
    for (const line of body.items) {
      if (!isRecord(line) || typeof line.productId !== "string" || !Number.isInteger(line.quantity) || Number(line.quantity) < 1 || Number(line.quantity) > 999) {
        throw new Error("A cart item has an invalid quantity.");
      }
      requested.set(line.productId, (requested.get(line.productId) ?? 0) + Number(line.quantity));
    }

    const { products } = await readStorefrontCatalog();
    const items: OrderItem[] = [...requested.entries()].map(([productId, quantity]) => {
      const product = products.find((candidate) => candidate.id === productId && candidate.status === "Active");
      if (!product) throw new Error("A product in your cart is no longer available. Please update your cart.");
      return { productId, name: product.name, sku: product.sku, quantity, unitPrice: product.price };
    });
    if (!isShippingMethod(body.shippingMethod)) throw new Error("Choose Standard or Express shipping.");
    const subtotal = items.reduce((total, item) => total + item.quantity * item.unitPrice, 0);
    const checkoutPricing = await readCheckoutSettings();
    if (!checkoutPricing.configured) {
      throw new Error("Checkout shipping and tax settings have not been configured yet. Please contact the store.");
    }
    const totals = calculateCheckoutTotals(subtotal, body.shippingMethod, checkoutPricing.settings);
    const shippingAddress = readAddress(body.shippingAddress, "Shipping");
    const billingAddress = body.billingSameAsShipping === true
      ? shippingAddress
      : readAddress(body.billingAddress, "Billing");
    const orderNumber = await createCustomerOrder({
      email,
      items,
      totals,
      shippingAddress,
      billingAddress,
      paymentMethod: selectedMethod.value,
      paymentMethodLabel: selectedMethod.label,
    });

    let emailWarning: string | undefined;
    try {
      const { shippingMethod, ...emailTotals } = totals;
      await sendZohoOrderEmails({
        orderNumber,
        customerEmail: email,
        items,
        ...emailTotals,
        shippingMethodLabel: shippingMethod === "express" ? "Express" : "Standard",
        paymentMethodLabel: selectedMethod.label,
        shippingAddress,
        billingAddress,
      });
    } catch (emailError) {
      const message = emailError instanceof Error ? emailError.message : "Unknown email error.";
      console.error(`Order ${orderNumber} was saved, but Zoho email delivery failed: ${message}`);
      emailWarning = "Your order was received, but email notifications are not available yet. Please save your order number.";
    }

    return NextResponse.json(
      { orderNumber, status: "Order received", totals, ...(emailWarning ? { emailWarning } : {}) },
      { status: 201 },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to submit your order.";
    const status = /DATABASE_URL|storage is not configured/i.test(message) ? 503 : 400;
    return NextResponse.json({ error: status === 503 ? "Guest checkout is not configured yet." : message }, { status });
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderNumber = url.searchParams.get("orderNumber")?.trim() ?? "";
  const email = url.searchParams.get("email")?.trim() ?? "";
  if (!orderNumber || !email) {
    return NextResponse.json({ error: "Enter your order number and email address." }, { status: 400 });
  }
  try {
    const order = await findCustomerOrder(orderNumber, email);
    if (!order) return NextResponse.json({ error: "No order matched those details." }, { status: 404 });
    return NextResponse.json({ order });
  } catch {
    return NextResponse.json({ error: "Order tracking is temporarily unavailable." }, { status: 503 });
  }
}
