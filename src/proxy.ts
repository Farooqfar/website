import { NextResponse, type NextRequest } from "next/server";
import {
  PREVIEW_API,
  PREVIEW_COOKIE,
  PREVIEW_PAGE,
  previewPassword,
  previewToken,
  safeNext,
  sameToken,
} from "@/lib/preview-lock";

// The preview lock's gate (see lib/preview-lock.ts). With no PREVIEW_PASSWORD
// it does nothing. With one, a browser without the unlock cookie is sent to
// the password page (pages) or gets a 401 (data, images, form posts), and
// every response says noindex. Redirects are built on the request's own URL;
// Next.js sends them as a relative Location, so they keep the address and
// https of whatever host or tunnel the site is behind.
export function proxy(req: NextRequest) {
  const password = previewPassword();
  const { pathname } = req.nextUrl;
  // Lock off: the password page has nothing to do
  if (!password) return pathname === PREVIEW_PAGE ? redirect(req, "/") : NextResponse.next();

  const cookie = req.cookies.get(PREVIEW_COOKIE)?.value;
  const unlocked = !!cookie && sameToken(cookie, previewToken(password));
  const isPage = pathname === PREVIEW_PAGE;

  let res: Response;
  if (unlocked && isPage) {
    // Already in: skip the form
    res = redirect(req, safeNext(req.nextUrl.searchParams.get("next")));
  } else if (unlocked || isPage || pathname === PREVIEW_API) {
    res = NextResponse.next();
    // Shared caches (a CDN) must never keep a page and hand it to someone
    // without the password
    res.headers.set("Cache-Control", "private, no-cache");
  } else if (req.method === "GET" && req.headers.get("accept")?.includes("text/html")) {
    const target = new URL(req.nextUrl);
    target.searchParams.delete("_rsc");
    const next = `${target.pathname}${target.search}`;
    res = redirect(req, next === "/" ? PREVIEW_PAGE : `${PREVIEW_PAGE}?next=${encodeURIComponent(next)}`);
  } else {
    res = Response.json(
      { error: { code: "preview_locked", message: "This preview needs its password. Reload the page to enter it." } },
      { status: 401, headers: { "Cache-Control": "private, no-store" } },
    );
  }
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  return res;
}

function redirect(req: NextRequest, path: string) {
  const res = NextResponse.redirect(new URL(path, req.url), 303);
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

export const config = {
  // Everything except the built scripts, styles and fonts (the password page
  // needs them), the favicon and the logo shown on the password page
  matcher: ["/((?!_next/static|favicon\\.ico|images/brand/an-logo\\.png).*)"],
};
