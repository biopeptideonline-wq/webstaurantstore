import { hasAdminSession, isAdminAuthConfigured } from "@/lib/admin-auth";
import { POLICY_IDS, readStorePolicies, saveStorePolicy, type PolicyId } from "@/lib/policy-content-db";

function authorized(request: Request) {
  if (!isAdminAuthConfigured()) return Response.json({ error: "Admin sign-in is not configured." }, { status: 503 });
  if (!hasAdminSession(request)) return Response.json({ error: "Sign in to manage store policies." }, { status: 401 });
  return null;
}

export async function GET(request: Request) {
  const denied = authorized(request);
  if (denied) return denied;
  try {
    return Response.json({ policies: await readStorePolicies() });
  } catch (error) {
    console.error("Policy read error:", error);
    return Response.json({ error: "Unable to load store policies." }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  const denied = authorized(request);
  if (denied) return denied;
  try {
    const body: unknown = await request.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return Response.json({ error: "Policy data must be an object." }, { status: 400 });
    }
    const input = body as Record<string, unknown>;
    if (typeof input.id !== "string" || !POLICY_IDS.includes(input.id as PolicyId)) {
      return Response.json({ error: "Choose a valid policy." }, { status: 400 });
    }
    if (typeof input.title !== "string" || !input.title.trim() || input.title.length > 120) {
      return Response.json({ error: "Policy title is required and must be 120 characters or fewer." }, { status: 400 });
    }
    if (typeof input.updatedAt !== "string" || input.updatedAt.length > 80) {
      return Response.json({ error: "Last updated must be 80 characters or fewer." }, { status: 400 });
    }
    if (typeof input.content !== "string" || input.content.length > 100000) {
      return Response.json({ error: "Policy content is required and must be 100,000 characters or fewer." }, { status: 400 });
    }
    const policy = {
      id: input.id as PolicyId,
      title: input.title.trim(),
      updatedAt: input.updatedAt.trim(),
      content: input.content.trim(),
    };
    if (!policy.content) return Response.json({ error: "Policy content cannot be empty." }, { status: 400 });
    await saveStorePolicy(policy);
    return Response.json({ policy });
  } catch (error) {
    console.error("Policy save error:", error);
    return Response.json({ error: "Unable to save this policy." }, { status: 500 });
  }
}
