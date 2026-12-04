import {
  ADMIN_COOKIE,
  ADMIN_SESSION_SECONDS,
  checkAdminPassword,
  createAdminSessionToken,
  hasAdminSession,
  isAdminAuthConfigured,
} from "@/lib/admin-auth";

type Credentials = {
  password?: unknown;
};

function isCredentials(value: unknown): value is Credentials {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function sessionCookie(value: string, maxAge: number) {
  const secure = process.env.NODE_ENV === "production" ? "; Secure" : "";
  return `${ADMIN_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}

export async function GET(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json({ configured: false, authenticated: false });
  }
  return Response.json({
    configured: true,
    authenticated: hasAdminSession(request),
  });
}

export async function POST(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json(
      {
        error:
          "Admin sign-in is not configured. Set ADMIN_PASSWORD and a 32-character ADMIN_SESSION_SECRET.",
      },
      { status: 503 },
    );
  }

  let credentials: unknown;
  try {
    credentials = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isCredentials(credentials) || typeof credentials.password !== "string") {
    return Response.json(
      { error: "A password is required." },
      { status: 400 },
    );
  }
  if (!checkAdminPassword(credentials.password)) {
    return Response.json({ error: "The password is incorrect." }, { status: 401 });
  }

  return Response.json(
    { authenticated: true },
    {
      headers: {
        "Set-Cookie": sessionCookie(
          createAdminSessionToken(),
          ADMIN_SESSION_SECONDS,
        ),
      },
    },
  );
}

export async function DELETE() {
  return Response.json(
    { authenticated: false },
    { headers: { "Set-Cookie": sessionCookie("", 0) } },
  );
}
