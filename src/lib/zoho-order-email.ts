import nodemailer from "nodemailer";
import type { TaxPriceMode } from "@/lib/checkout-pricing";
import type { OrderAddress, OrderItem } from "./orders-db";
import { formatPrice } from "./format-price";

type OrderEmail = {
  orderNumber: string;
  customerEmail: string;
  shippingMethodLabel: string;
  shippingCost: number;
  taxRatePercent: number;
  taxPriceMode: TaxPriceMode;
  taxAmount: number;
  total: number;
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

function getTaxLabel(order: OrderEmail) {
  return order.taxPriceMode === "included" ? "Sales tax (included)" : "Sales tax";
}

function getSubtotalLabel(order: OrderEmail) {
  return order.taxPriceMode === "included" ? "Subtotal (tax included)" : "Subtotal";
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function formatAddressHtml(address: OrderAddress) {
  return [
    `${address.firstName} ${address.lastName}`,
    address.address1,
    address.address2,
    `${address.city}, ${address.state} ${address.postalCode}`,
    address.country,
    address.phone ? `Phone: ${address.phone}` : "",
    `${address.locationType} address`,
  ].filter(Boolean).map((line) =>
    `<div style="margin:0 0 3px;color:#45523f;font-size:14px;line-height:1.45;">${escapeHtml(line)}</div>`,
  ).join("");
}

function buildOrderEmailHtml(order: OrderEmail, heading: string, includeBillingAddress: boolean) {
  const customerName = `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}`.trim();
  const submittedAt = new Date().toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
  const items = order.items.map((item) => `
    <tr>
      <td style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;line-height:1.45;">
        ${escapeHtml(item.name)}
        <div style="margin-top:3px;color:#71806c;font-size:12px;">SKU ${escapeHtml(item.sku)}</div>
      </td>
      <td align="center" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;">${item.quantity}</td>
      <td align="right" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;white-space:nowrap;">${escapeHtml(formatPrice(item.unitPrice * item.quantity))}</td>
    </tr>`).join("");
  const taxLabel = getTaxLabel(order);
  const totals = `
    <tr>
      <th colspan="2" align="left" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;">${getSubtotalLabel(order)}</th>
      <td align="right" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;white-space:nowrap;">${escapeHtml(formatPrice(order.subtotal))}</td>
    </tr>
    <tr>
      <th colspan="2" align="left" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;">${escapeHtml(order.shippingMethodLabel)} shipping</th>
      <td align="right" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;white-space:nowrap;">${escapeHtml(formatPrice(order.shippingCost))}</td>
    </tr>
    <tr>
      <th colspan="2" align="left" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;">${taxLabel} (${escapeHtml(String(order.taxRatePercent))}%)</th>
      <td align="right" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;white-space:nowrap;">${escapeHtml(formatPrice(order.taxAmount))}</td>
    </tr>
    <tr>
      <th colspan="2" align="left" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;">Payment</th>
      <td align="right" style="border:1px solid #dfe7da;padding:10px;color:#34402f;font-size:14px;">${escapeHtml(order.paymentMethodLabel)}</td>
    </tr>
    <tr>
      <th colspan="2" align="left" style="border:1px solid #dfe7da;padding:10px;color:#1d5c00;font-size:14px;">Order total</th>
      <td align="right" style="border:1px solid #dfe7da;padding:10px;color:#1d5c00;font-size:14px;font-weight:bold;white-space:nowrap;">${escapeHtml(formatPrice(order.total))}</td>
    </tr>`;
  const billingAddress = includeBillingAddress ? `
    <tr>
      <td style="padding:14px 0 0;">
        <h2 style="margin:0 0 8px;color:#1d5c00;font-size:15px;line-height:1.35;">Billing address</h2>
        ${formatAddressHtml(order.billingAddress)}
      </td>
    </tr>` : "";

  return `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
  <body style="margin:0;padding:20px 10px;background:#f5f6f4;font-family:Arial,Helvetica,sans-serif;color:#34402f;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;">
      <tr><td align="center">
        <table width="640" cellpadding="0" cellspacing="0" style="width:100%;max-width:640px;border:1px solid #dfe7da;border-collapse:collapse;background:#ffffff;">
          <tr>
            <td style="border-top:6px solid #1b1c1e;padding:16px 18px;background:#298200;color:#ffffff;">
              <h1 style="margin:0;font-size:21px;line-height:1.3;font-weight:700;">${escapeHtml(heading)} #${escapeHtml(order.orderNumber)}</h1>
              <p style="margin:5px 0 0;color:#e8f2e3;font-size:13px;line-height:1.45;">
                ${escapeHtml(customerName)} &middot; ${escapeHtml(submittedAt)} &middot; ${escapeHtml(formatPrice(order.total))}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:16px 18px;">
              <table width="100%" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;">
                <thead>
                  <tr style="background:#f3f6f1;">
                    <th align="left" style="border:1px solid #dfe7da;padding:10px;color:#303b2b;font-size:14px;">Product</th>
                    <th align="center" style="border:1px solid #dfe7da;padding:10px;color:#303b2b;font-size:14px;">Qty</th>
                    <th align="right" style="border:1px solid #dfe7da;padding:10px;color:#303b2b;font-size:14px;">Price</th>
                  </tr>
                </thead>
                <tbody>${items}</tbody>
                <tfoot>${totals}</tfoot>
              </table>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="width:100%;margin-top:14px;border:1px solid #dfe7da;border-collapse:collapse;">
                <tr>
                  <td style="padding:12px;">
                    <h2 style="margin:0 0 8px;color:#1d5c00;font-size:15px;line-height:1.35;">Customer &amp; shipping</h2>
                    ${formatAddressHtml(order.shippingAddress)}
                    <div style="margin-top:3px;color:#1d5c00;font-size:14px;line-height:1.45;">${escapeHtml(order.customerEmail)}</div>
                  </td>
                </tr>
                ${billingAddress}
              </table>
              <p style="margin:14px 0 0;color:#53614e;font-size:13px;line-height:1.5;">
                No payment has been collected. The order total includes the selected shipping method and calculated tax. Payment instructions will be confirmed before processing.
              </p>
            </td>
          </tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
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
          "Shipping address:",
          formatAddress(order.shippingAddress),
          "",
          "Items:",
          itemLines,
          "",
          `Preferred payment method: ${order.paymentMethodLabel}`,
          `${getSubtotalLabel(order)}: ${formatPrice(order.subtotal)}`,
          `Shipping (${order.shippingMethodLabel}): ${formatPrice(order.shippingCost)}`,
          `${getTaxLabel(order)}: ${formatPrice(order.taxAmount)} (${order.taxRatePercent}%)`,
          `Order total: ${formatPrice(order.total)}`,
          "",
          `Tax is ${order.taxPriceMode === "included" ? "included in product and shipping prices" : "added at checkout"}.`,
          "",
          "No payment has been collected. We will confirm payment instructions before processing your order.",
        ].join("\n"),
        html: buildOrderEmailHtml(order, "Order received", false),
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
          `${getSubtotalLabel(order)}: ${formatPrice(order.subtotal)}`,
          `Shipping (${order.shippingMethodLabel}): ${formatPrice(order.shippingCost)}`,
          `${getTaxLabel(order)}: ${formatPrice(order.taxAmount)} (${order.taxRatePercent}%)`,
          `Order total: ${formatPrice(order.total)}`,
          `Tax is ${order.taxPriceMode === "included" ? "included in product and shipping prices" : "added at checkout"}.`,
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
        html: buildOrderEmailHtml(order, "New order", true),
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
