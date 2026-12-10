"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE, AUTH_MAX_AGE, safeEqual, safeNextPath, tokenFor } from "@/lib/auth";

export type LoginState = { error?: string };

/** Secure cookie when the site is served over HTTPS (Dokploy's proxy sets this header). */
async function secureCookie() {
  const h = await headers();
  return h.get("x-forwarded-proto") === "https";
}

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const expected = process.env.APP_PASSWORD;
  if (!expected) redirect("/");

  const password = String(formData.get("password") ?? "");
  const [given, wanted] = await Promise.all([tokenFor(password), tokenFor(expected)]);

  if (!password || !safeEqual(given, wanted)) {
    // Slow down guessing a little.
    await new Promise((r) => setTimeout(r, 800));
    return { error: "That's not it. Try again!" };
  }

  (await cookies()).set(AUTH_COOKIE, wanted, {
    httpOnly: true,
    sameSite: "lax",
    secure: await secureCookie(),
    path: "/",
    maxAge: AUTH_MAX_AGE,
  });
  redirect(safeNextPath(formData.get("next")));
}

export async function logout() {
  (await cookies()).delete(AUTH_COOKIE);
  redirect("/login");
}
