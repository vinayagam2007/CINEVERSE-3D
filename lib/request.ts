/**
 * Same-origin guard for cookie-authenticated mutations. Browsers send `Origin`
 * on cross-site POST/PATCH/DELETE requests, so comparing it with the request
 * host blocks CSRF without a token. Non-browser clients that omit Origin are
 * still allowed, and `Sec-Fetch-Site` catches browsers that strip it.
 */
export function isSameOrigin(request: Request): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite === "cross-site") return false;

  const origin = request.headers.get("origin");
  if (!origin) return true;

  try {
    const originHost = new URL(origin).host;
    const host =
      request.headers.get("x-forwarded-host") ??
      request.headers.get("host") ??
      new URL(request.url).host;
    return originHost === host;
  } catch {
    return false;
  }
}
