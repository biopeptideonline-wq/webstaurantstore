import { NextResponse } from "next/server";
import { hasAdminSession, isAdminAuthConfigured } from "@/lib/admin-auth";
import { listCustomerOrders, updateCustomerOrder } from "@/lib/orders-db";

const orderStatuses = ["Order received", "Confirmed", "Processing", "Shipped", "Delivered", "Cancelled"];

function authorized(request: Request) {
  if (!isAdminAuthConfigured()) {
    return NextResponse.json({ error: "Admin sign-in is not configured." }, { status: 503 });
  }
  if (!hasAdminSession(request)) {
    return NextResponse.json({ error: "Sign in to manage orders." }, { status: 401 });
  }
  return null;
}

export async function GET(request: Request) {
  const denied = authorized(request);
  if (denied) return denied;
  try {
    return NextResponse.json({ orders: await listCustomerOrders() });
  } catch {
    return NextResponse.json({ error: "Unable to load orders." }, { status: 503 });
  }
}

export async function PATCH(request: Request) {
  const denied = authorized(request);
  if (denied) return denied;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid order update." }, { status: 400 });
  }
  const update = body as Record<string, unknown>;
  const orderNumber = typeof update.orderNumber === "string" ? update.orderNumber.trim() : "";
  const status = typeof update.status === "string" ? update.status : "";
  const trackingNumber = typeof update.trackingNumber === "string" ? update.trackingNumber.trim() : "";
  const paymentReceived = update.paymentReceived;
  if (!orderNumber || !orderStatuses.includes(status) || typeof paymentReceived !== "boolean" || trackingNumber.length > 120) {
    return NextResponse.json({ error: "Enter a valid order status, payment status, and tracking number." }, { status: 400 });
  }
  try {
    const updated = await updateCustomerOrder(orderNumber, status, trackingNumber, paymentReceived);
    return updated
      ? NextResponse.json({ saved: true })
      : NextResponse.json({ error: "Order not found." }, { status: 404 });
  } catch {
    return NextResponse.json({ error: "Unable to save order changes." }, { status: 503 });
  }
}
