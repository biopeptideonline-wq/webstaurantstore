import { hasAdminSession, isAdminAuthConfigured } from "@/lib/admin-auth";
import { parseCheckoutSettings } from "@/lib/checkout-pricing";
import { readCheckoutSettings, saveCheckoutSettings } from "@/lib/checkout-settings-db";

function authorized(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json({ error: "Admin sign-in is not configured." }, { status: 503 });
  }
  if (!hasAdminSession(request)) {
    return Response.json({ error: "Sign in to manage checkout settings." }, { status: 401 });
  }
  return null;
}

export async function GET(request: Request) {
  const denied = authorized(request);
  if (denied) return denied;
  try {
    return Response.json(await readCheckoutSettings());
  } catch (error) {
    console.error("Checkout settings read error:", error);
    return Response.json({ error: "Unable to load checkout settings. Check the database configuration." }, { status: 503 });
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
    return Response.json({ error: "Checkout settings must be an object." }, { status: 400 });
  }
  let settings;
  try {
    settings = parseCheckoutSettings(body.settings);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Invalid checkout settings." }, { status: 400 });
  }
  try {
    await saveCheckoutSettings(settings);
    return Response.json({ settings, configured: true });
  } catch (error) {
    console.error("Checkout settings save error:", error);
    return Response.json({ error: "Unable to save checkout settings. Check the database configuration." }, { status: 503 });
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
