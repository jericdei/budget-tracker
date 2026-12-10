/**
 * Simple shared-password lock. The cookie holds an HMAC of a fixed label keyed by
 * APP_PASSWORD, never the password itself, so changing the password signs everyone out.
 * Uses Web Crypto so it runs in the proxy as well as in server actions.
 */

export const AUTH_COOKIE = "bebecorn_auth";
export const AUTH_MAX_AGE = 60 * 60 * 24 * 365; // one year

/** Lock is on only when APP_PASSWORD is set (it's required in docker-compose). */
export function isAuthEnabled() {
  return !!process.env.APP_PASSWORD;
}

export async function tokenFor(password: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(password),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode("bebecorn-finance:v1"));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Constant-time string comparison. */
export function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function isValidToken(token: string | undefined) {
  const password = process.env.APP_PASSWORD;
  if (!password) return true;
  if (!token) return false;
  return safeEqual(token, await tokenFor(password));
}

/** Only allow same-site relative paths as a post-login redirect. */
export function safeNextPath(next: unknown) {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//")
    ? next
    : "/";
}
