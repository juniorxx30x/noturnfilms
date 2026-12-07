// Shared by the auth pages (Login, Register, and any page that resumes a flow
// after sign-in, e.g. the MCP OAuth consent page). Keep the redirect
// validation in one place — it is security-sensitive and easy to drift.

// Auth screens must never be a post-login destination: bouncing back to them is
// what produced the /login?from_url=/login?from_url=... redirect loop.
const AUTH_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password", "/mfa"];

export function isAuthPath(pathname) {
  const path = String(pathname || "")
    .split("?")[0]
    .split("#")[0]
    .replace(/\/+$/, "");
  return AUTH_ROUTES.includes(path || "/");
}

// Resolve ?returnTo= (or the platform's ?from_url=) to a safe same-origin path,
// else "/".
//
// The same-origin check alone is not enough: a value like /.//evil.com or
// /\evil.com parses same-origin but normalizes to a protocol-relative
// //evil.com when assigned to location.href — an open redirect. So require the
// resolved path to be exactly one leading slash (no "//" prefix, no backslash).
export function safeReturnTo() {
  const params = new URLSearchParams(window.location.search);
  const raw = params.get("returnTo") || params.get("from_url");
  if (!raw) return "/";
  try {
    const url = new URL(raw, window.location.origin);
    if (url.origin !== window.location.origin) return "/";
    // Strip app-bootstrap params: app-params.js persists these from the URL into
    // localStorage before the SDK initializes, so a crafted returnTo could
    // otherwise poison the freshly issued session — repointing the app at an
    // attacker's backend (app_base_url/app_id/functions_version) or overwriting
    // the token. Nested returnTo/from_url are removed too so a crafted link
    // cannot keep wrapping the redirect.
    for (const p of [
      "access_token",
      "clear_access_token",
      "app_id",
      "app_base_url",
      "functions_version",
      "from_url",
      "returnTo",
    ]) {
      url.searchParams.delete(p);
    }
    const path = url.pathname + url.search;
    if (!path.startsWith("/") || path.startsWith("//") || path.includes("\\")) return "/";
    if (isAuthPath(path)) return "/";
    return path;
  } catch {
    return "/";
  }
}