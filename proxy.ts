import { NextResponse, type NextRequest } from "next/server";
import { AUTH_COOKIE, isAuthEnabled, isValidToken } from "@/lib/auth";

/** Sends anyone without a valid unlock cookie to /login. */
export async function proxy(request: NextRequest) {
  if (!isAuthEnabled()) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (pathname === "/login") return NextResponse.next();

  if (await isValidToken(request.cookies.get(AUTH_COOKIE)?.value)) {
    return NextResponse.next();
  }

  // Server actions and other non-GET requests get a plain 401 instead of a redirect.
  if (request.method !== "GET" && request.method !== "HEAD") {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.search = "";
  if (pathname !== "/") url.searchParams.set("next", pathname + search);
  return NextResponse.redirect(url);
}

export const config = {
  // Everything except Next's static assets and the app icons.
  matcher: ["/((?!_next/static|_next/image|icon.svg|apple-icon.png|favicon.ico).*)"],
};
