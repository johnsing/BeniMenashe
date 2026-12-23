import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

const handleI18nRouting = createMiddleware(routing);

export default function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Retired Thadou locale: send old /td links to their English equivalents.
  if (pathname === "/td" || pathname.startsWith("/td/")) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(3) || "/";
    return NextResponse.redirect(url);
  }

  // Library is the home page; send the bare locale routes there.
  if (pathname === "/" || pathname === "/en" || pathname === "/en/") {
    return NextResponse.redirect(new URL("/library", request.url));
  }
  if (pathname === "/he" || pathname === "/he/") {
    return NextResponse.redirect(new URL("/he/library", request.url));
  }

  return handleI18nRouting(request);
}

export const config = {
  // Run on pages only — skip API routes, Next internals and static files.
  matcher: "/((?!api|trpc|_next|_vercel|.*\\..*).*)",
};
