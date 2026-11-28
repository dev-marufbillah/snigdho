import { NextResponse, type NextRequest } from "next/server";

/**
 * Edge guard for the admin area.
 *
 * This only performs a cheap cookie-presence + JWT-shape check to redirect
 * anonymous visitors early. The authoritative authorisation check (signature
 * verification, DB lookup, role permissions) happens server-side in
 * `admin/(protected)/layout.tsx` and in every API route — never here alone.
 */
const ADMIN_COOKIE = "snigdho_admin";

function looksLikeJwt(value: string): boolean {
  return value.split(".").length === 3;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin" || pathname === "/admin/") {
    return NextResponse.redirect(new URL("/admin/dashboard", request.url));
  }

  const isLogin = pathname === "/admin/login";
  const token = request.cookies.get(ADMIN_COOKIE)?.value;

  if (!isLogin && !token) {
    const url = new URL("/admin/login", request.url);
    return NextResponse.redirect(url);
  }

  if (!isLogin && token && !looksLikeJwt(token)) {
    const response = NextResponse.redirect(new URL("/admin/login", request.url));
    response.cookies.delete(ADMIN_COOKIE);
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin", "/admin/:path*"],
};
