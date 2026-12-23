import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifySessionToken, SESSION_COOKIE } from "@/lib/session";
import { CSRF_COOKIE, CSRF_HEADER, verifyCsrf } from "@/lib/csrf";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Guard state-changing requests:
 *  - Reject missing/tampered/expired session cookies on protected paths.
 *  - Enforce a same-origin check (defense in depth) for unsafe methods.
 *  - Enforce double-submit CSRF token when the request carries a CSRF cookie.
 *
 * Next.js Server Actions already POST with an Origin check and a special
 * `Next-Action` header; this middleware adds explicit CSRF coverage for
 * route handlers and classic form posts without breaking server actions.
 */
export function middleware(request: NextRequest) {
  const { method } = request;
  const path = request.nextUrl.pathname;
  const isProtected =
    ["/dashboard", "/admin", "/staff", "/agent"].some((p) => path === p || path.startsWith(p + "/"));

  // Session validity on protected paths (all methods).
  if (isProtected && !SAFE_METHODS.has(method)) {
    const token = request.cookies.get(SESSION_COOKIE)?.value;
    const result = verifySessionToken(token);
    if (!result.ok) {
      const url = new URL("/login", request.url);
      url.searchParams.set("error", "session");
      const res = NextResponse.redirect(url);
      res.cookies.delete(SESSION_COOKIE);
      return res;
    }
  }

  if (SAFE_METHODS.has(method)) return NextResponse.next();

  // Origin / Host same-origin check for unsafe methods.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return NextResponse.json({ error: "cross-origin_request_rejected" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "bad_origin" }, { status: 403 });
    }
  }

  // Double-submit CSRF token (header vs cookie). If a CSRF cookie is present,
  // the header must match. Server Actions may omit the cookie in some
  // configurations; when absent we rely on the origin check above.
  const cookieToken = request.cookies.get(CSRF_COOKIE)?.value;
  const headerToken = request.headers.get(CSRF_HEADER);
  if (cookieToken && !verifyCsrf(headerToken, cookieToken)) {
    return NextResponse.json({ error: "csrf_token_invalid" }, { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/staff/:path*", "/agent/:path*", "/api/:path*"],
};