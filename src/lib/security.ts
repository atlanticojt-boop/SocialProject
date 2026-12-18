import { ApiError } from "./api";

// CSRF defence for state-changing requests: the cookie is SameSite=Lax, and we also
// require the Origin header (when present) to match this site.
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin) {
    let ok = false;
    try {
      ok = new URL(origin).host === host;
    } catch {
      ok = false;
    }
    if (!ok) throw new ApiError(403, "Cross-origin request blocked.");
    return;
  }
  if (req.headers.get("sec-fetch-site") === "cross-site") {
    throw new ApiError(403, "Cross-origin request blocked.");
  }
}

// Only trustworthy when the app runs behind a proxy you control that sets x-forwarded-for.
export function clientIp(req: Request): string | null {
  const forwarded = req.headers.get("x-forwarded-for");
  return forwarded ? forwarded.split(",")[0].trim() : null;
}
