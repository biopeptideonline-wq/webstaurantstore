import { createHmac, timingSafeEqual } from "node:crypto";

export const ADMIN_COOKIE = "supplydesk_admin";
export const ADMIN_SESSION_SECONDS = 60 * 60 * 8;

function getAuthSettings() {
  const password = process.env.ADMIN_PASSWORD;
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!password || !secret || secret.length < 32) return null;
  return { password, secret };
}

export function isAdminAuthConfigured() {
  return getAuthSettings() !== null;
}

export function checkAdminPassword(candidate: string) {
  const settings = getAuthSettings();
  if (!settings) return false;
  const expected = Buffer.from(settings.password);
  const provided = Buffer.from(candidate);
  return (
    expected.length === provided.length &&
    timingSafeEqual(expected, provided)
  );
}

export function createAdminSessionToken() {
  const settings = getAuthSettings();
  if (!settings) {
    throw new Error("Admin sign-in is not configured.");
  }
  const expiresAt = String(Date.now() + ADMIN_SESSION_SECONDS * 1000);
  const signature = createHmac("sha256", settings.secret)
    .update(expiresAt)
    .digest("base64url");
  return `${expiresAt}.${signature}`;
}

export function hasAdminSession(request: Request) {
  const settings = getAuthSettings();
  if (!settings) return false;

  const cookieHeader = request.headers.get("cookie") ?? "";
  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${ADMIN_COOKIE}=`));
  const token = cookie?.slice(ADMIN_COOKIE.length + 1);
  if (!token) return false;

  const [expiresAt, signature, extra] = token.split(".");
  if (!expiresAt || !signature || extra) return false;
  const expected = createHmac("sha256", settings.secret)
    .update(expiresAt)
    .digest();
  const provided = Buffer.from(signature, "base64url");
  if (
    expected.length !== provided.length ||
    !timingSafeEqual(expected, provided)
  ) {
    return false;
  }
  return Number(expiresAt) > Date.now();
}
