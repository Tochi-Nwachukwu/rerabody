import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";

import { COMING_SOON_PATH, isGatedPath } from "@/lib/coming-soon";
import { comingSoonEnabled, isStaffSession } from "@/server/coming-soon-gate";

const PUBLIC_ADMIN_PATHS = ["/admin/login", "/admin/accept-invite"];

function under(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

/**
 * 1. Admin and account pages: optimistic redirect when there is no session cookie. Every
 *    admin page and action still validates the session and permission on the server.
 * 2. Coming soon mode: visitors get the waitlist page in place of the store. Staff pass.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  if (under(pathname, "/admin") || under(pathname, "/account")) {
    if (PUBLIC_ADMIN_PATHS.some((p) => under(pathname, p))) return NextResponse.next();
    if (!getSessionCookie(request)) {
      const url = new URL(pathname.startsWith("/admin") ? "/admin/login" : "/login", request.url);
      url.searchParams.set("next", pathname + search);
      return NextResponse.redirect(url);
    }
    if (pathname.startsWith("/admin")) return NextResponse.next();
  }

  if (isGatedPath(pathname) && (await comingSoonEnabled())) {
    if (!(await isStaffSession(getSessionCookie(request)))) {
      return NextResponse.rewrite(new URL(COMING_SOON_PATH, request.url));
    }
  }
  // While the store is open, the waitlist page has nothing to collect.
  if (pathname === COMING_SOON_PATH && !(await comingSoonEnabled())) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  // Everything except build assets and files with an extension (photos, logos, robots.txt).
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]{2,5}$).*)"],
};
