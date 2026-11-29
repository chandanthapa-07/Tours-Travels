import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const token = request.cookies.get("session")?.value;
  const path = request.nextUrl.pathname;
  const protectedPrefixes = ["/dashboard", "/admin", "/staff", "/agent"];
  const isProtected = protectedPrefixes.some((p) => path.startsWith(p));
  if (isProtected && !token) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  return NextResponse.next();
}

export const config = { matcher: ["/dashboard/:path*", "/admin/:path*", "/staff/:path*", "/agent/:path*"] };
