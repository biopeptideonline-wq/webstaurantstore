import { hasAdminSession, isAdminAuthConfigured } from "@/lib/admin-auth";
import { parsePaymentMethods } from "@/lib/payment-methods";
import { readPaymentMethods, savePaymentMethods } from "@/lib/payment-methods-db";

function authorized(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json({ error: "Admin sign-in is not configured." }, { status: 503 });
  }
  if (!hasAdminSession(request)) {
    return Response.json({ error: "Sign in to manage payment methods." }, { status: 401 });
  }
  return null;
}

export async function GET(request: Request) {
  const denied = authorized(request);
  if (denied) return denied;
  try {
    return Response.json({ paymentMethods: await readPaymentMethods() });
  } catch (error) {
    console.error("Payment method read error:", error);
    return Response.json({ error: "Unable to load payment methods. Check the database configuration." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const denied = authorized(request);
  if (denied) return denied;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isRecord(body)) {
    return Response.json({ error: "Payment method settings must be an object." }, { status: 400 });
  }
  let methods;
  try {
    methods = parsePaymentMethods(body.paymentMethods);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Invalid payment methods." }, { status: 400 });
  }
  try {
    await savePaymentMethods(methods);
    return Response.json({ paymentMethods: methods });
  } catch (error) {
    console.error("Payment method save error:", error);
    return Response.json({ error: "Unable to save payment methods. Check the database configuration." }, { status: 503 });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
