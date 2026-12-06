import type { NextRequest } from "next/server";
import { rateLimit } from "@/lib/server/security";
import {
  PREVIEW_COOKIE,
  PREVIEW_MAX_AGE,
  PREVIEW_PAGE,
  previewPassword,
  previewToken,
  safeNext,
  sameToken,
} from "@/lib/preview-lock";

// POST /api/preview: the preview lock's password form (a plain HTML form, so
// it works before any script loads). Right password: sets the unlock cookie
// and goes back to the page the visitor asked for. Wrong: back to the form
// with a message. Redirects use a relative Location, so they stay on the
// host or tunnel the visitor came through.
export async function POST(req: NextRequest) {
  // Only this site's own form (browsers send Sec-Fetch-Site on form posts)
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") {
    return new Response("Requests from other sites aren't allowed.", { status: 403 });
  }
  if (Number(req.headers.get("content-length") ?? 0) > 4096) {
    return new Response("Request too large.", { status: 413 });
  }

  const form = await req.formData().catch(() => null);
  const next = safeNext(form?.get("next"));
  const password = previewPassword();
  // Lock turned off since the form was opened
  if (!password) return redirect(next);

  const back = (error: "wrong" | "busy") => {
    const query = new URLSearchParams({ error });
    if (next !== "/") query.set("next", next);
    return redirect(`${PREVIEW_PAGE}?${query}`);
  };

  try {
    rateLimit(req, "preview", 10, 10 * 60 * 1000);
  } catch {
    return back("busy");
  }

  const entered = form?.get("password");
  const token = previewToken(password);
  if (typeof entered !== "string" || !sameToken(previewToken(entered.trim()), token)) return back("wrong");

  const res = redirect(next);
  res.headers.append(
    "Set-Cookie",
    [
      `${PREVIEW_COOKIE}=${token}`,
      "Path=/",
      `Max-Age=${PREVIEW_MAX_AGE}`,
      "HttpOnly",
      "SameSite=Lax",
      ...(process.env.NODE_ENV === "production" ? ["Secure"] : []),
    ].join("; "),
  );
  return res;
}

function redirect(location: string) {
  return new Response(null, { status: 303, headers: { Location: location, "Cache-Control": "private, no-store" } });
}
