import nodemailer from "nodemailer";
import type { OrderAddress, OrderItem } from "./orders-db";
import { formatPrice } from "./format-price";

type OrderEmail = {
  orderNumber: string;
  customerEmail: string;
  paymentMethodLabel: string;
  items: OrderItem[];
  subtotal: number;
  shippingAddress: OrderAddress;
  billingAddress: OrderAddress;
};

function getZohoConfig() {
  const host = process.env.ZOHO_SMTP_HOST?.trim() ?? "";
  const port = Number(process.env.ZOHO_SMTP_PORT);
  const sender = process.env.ZOHO_SMTP_USER?.trim() ?? "";
  const password = process.env.ZOHO_SMTP_APP_PASSWORD?.trim() ?? "";
  const orderRecipient = process.env.ZOHO_ORDER_NOTIFICATION_EMAIL?.trim() ?? "";
  const missing = [
    ["ZOHO_SMTP_HOST", host],
    ["ZOHO_SMTP_PORT", process.env.ZOHO_SMTP_PORT],
    ["ZOHO_SMTP_USER", sender],
    ["ZOHO_SMTP_APP_PASSWORD", password],
    ["ZOHO_ORDER_NOTIFICATION_EMAIL", orderRecipient],
  ].filter(([, value]) => !value).map(([name]) => name);

  if (missing.length) {
    throw new Error(`Missing Zoho mail settings: ${missing.join(", ")}.`);
  }
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("ZOHO_SMTP_PORT must be a valid port number.");
  }
  if (!isEmailAddress(sender) || !isEmailAddress(orderRecipient)) {
    throw new Error("Zoho sender and order notification settings must be valid email addresses.");
  }

  return { host, port, sender, password, orderRecipient };
}

function isEmailAddress(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

function formatAddress(address: OrderAddress) {
  return [
    `${address.firstName} ${address.lastName}`,
    address.address1,
    address.address2,
    `${address.city}, ${address.state} ${address.postalCode}`,
    address.country,
    `Phone: ${address.phone}`,
    `Location: ${address.locationType}`,
  ].filter(Boolean).join("\n");
}

function formatItems(items: OrderItem[]) {
  return items.map((item) =>
    `${item.quantity} x ${item.name} (SKU ${item.sku}) - ${formatPrice(item.unitPrice)} each - ${formatPrice(item.unitPrice * item.quantity)} total`,
  ).join("\n");
}

export async function sendZohoOrderEmails(order: OrderEmail) {
  const config = getZohoConfig();
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    requireTLS: config.port === 587,
    auth: { user: config.sender, pass: config.password },
    connectionTimeout: 15_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  const from = { name: "WebstaurantStore Orders", address: config.sender };
  const itemLines = formatItems(order.items);
  const deliveries = [
    {
      label: "customer confirmation",
      message: {
        from,
        to: order.customerEmail,
        subject: `Order request received - ${order.orderNumber}`,
        text: [
          `Hello ${order.shippingAddress.firstName},`,
          "",
          `We received your order request ${order.orderNumber}.`,
          "",
          "Items:",
          itemLines,
          "",
          `Preferred payment method: ${order.paymentMethodLabel}`,
          `Order subtotal: ${formatPrice(order.subtotal)}`,
          "",
          "No payment has been collected. We will confirm shipping, taxes, and payment instructions before processing your order.",
        ].join("\n"),
      },
    },
    {
      label: "store order alert",
      message: {
        from,
        to: config.orderRecipient,
        replyTo: order.customerEmail,
        subject: `New order request - ${order.orderNumber}`,
        text: [
          `New order request ${order.orderNumber}`,
          "",
          `Customer: ${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`,
          `Email: ${order.customerEmail}`,
          `Phone: ${order.shippingAddress.phone}`,
          `Preferred payment method: ${order.paymentMethodLabel}`,
          `Order subtotal: ${formatPrice(order.subtotal)}`,
          "",
          "Items:",
          itemLines,
          "",
          "Shipping address:",
          formatAddress(order.shippingAddress),
          "",
          "Billing address:",
          formatAddress(order.billingAddress),
        ].join("\n"),
      },
    },
  ];

  let results: PromiseSettledResult<unknown>[];
  try {
    results = await Promise.allSettled(
      deliveries.map(({ message }) => transporter.sendMail(message)),
    );
  } finally {
    transporter.close();
  }

  const failures = results.flatMap((result, index) => {
    if (result.status === "fulfilled") return [];
    const reason = result.reason instanceof Error ? result.reason.message : "Unknown mail error.";
    return [`${deliveries[index].label}: ${reason}`];
  });

  if (failures.length) {
    throw new Error(`Zoho order email delivery failed (${failures.join("; ")}).`);
  }
}
