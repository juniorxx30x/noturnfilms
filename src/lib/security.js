const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

// Client-side security helpers: input validation, sanitization, parameter
// validation, sign-in throttling and security event logging.
//
// These are defense in depth: React already escapes rendered text, the platform
// validates credentials server-side, and RLS enforces record access. These
// helpers stop malformed or hostile values before they reach the router, the
// database or an external API.

export const LIMITS = {
  email: 254,
  password: 200,
  title: 200,
  short: 500,
  long: 5000,
  url: 2048,
  list: 50,
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ID_RE = /^[A-Za-z0-9_-]{1,64}$/;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function isValidEmail(value) {
  if (typeof value !== "string") return false;
  const v = value.trim();
  return v.length > 0 && v.length <= LIMITS.email && EMAIL_RE.test(v);
}

// Trims, caps and strips control characters. Never treat this as the XSS
// barrier on its own — the value is still rendered through React, which escapes.
export function sanitizeText(value, max = LIMITS.short) {
  if (value === null || value === undefined) return "";
  return String(value).replace(CONTROL_CHARS_RE, "").slice(0, max).trim();
}

// Route params reach the router and entity lookups: accept entity ids, TMDB ids
// and our local_<id> form, and nothing else (path traversal, quotes, slashes).
export function isSafeContentId(value) {
  if (typeof value !== "string") return false;
  const raw = value.startsWith("local_") ? value.slice(6) : value;
  if (!raw) return false;
  return ID_RE.test(raw) || /^\d{1,12}$/.test(raw);
}

// Only absolute http(s) URLs or single-slash app paths are accepted, so a value
// can never become javascript:, data: or a protocol-relative //host redirect.
export function sanitizeUrl(value, max = LIMITS.url) {
  if (!value) return "";
  const raw = String(value).trim().slice(0, max);
  if (raw.startsWith("/")) return raw.startsWith("//") ? "" : raw;
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

export function toIntInRange(value, min, max) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  const i = Math.trunc(n);
  return i >= min && i <= max ? i : null;
}

export function toFloatInRange(value, min, max) {
  if (value === "" || value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return n >= min && n <= max ? n : null;
}

export function splitList(value, { max = LIMITS.list, itemMax = 60 } = {}) {
  return String(value || "")
    .split(",")
    .map((item) => sanitizeText(item, itemMax))
    .filter(Boolean)
    .slice(0, max);
}

// Fire-and-forget security event. Logging must never block or break a flow, and
// the function on the other side only persists allowlisted events, never
// credentials.
export function logSecurityEvent(event, { reference, details } = {}) {
  db.functions
    .invoke("securityLog", {
      event,
      reference: reference ? String(reference).slice(0, 64) : "",
      details: details ? sanitizeText(details, 300) : "",
    })
    .catch(() => {});
}

// ---------------------------------------------------------------------------
// Sign-in throttling
// Client-side brake on repeated failed sign-ins (the platform also rate-limits
// the auth endpoint). Bounded so a tampered localStorage value cannot grow.
// ---------------------------------------------------------------------------

const ATTEMPT_KEY = "nf_signin_attempts";
const MAX_ATTEMPTS = 5;
const WINDOW_MS = 15 * 60 * 1000;

function readAttempts() {
  try {
    const raw = localStorage.getItem(ATTEMPT_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((t) => Number.isFinite(t)).slice(-MAX_ATTEMPTS * 4);
  } catch {
    return [];
  }
}

function writeAttempts(list) {
  try {
    localStorage.setItem(ATTEMPT_KEY, JSON.stringify(list.slice(-MAX_ATTEMPTS * 4)));
  } catch {
    // Storage unavailable (private mode): fail open, the server still throttles.
  }
}

export function loginThrottleState() {
  const now = Date.now();
  const recent = readAttempts().filter((t) => now - t < WINDOW_MS);
  if (recent.length < MAX_ATTEMPTS) {
    return { blocked: false, remaining: MAX_ATTEMPTS - recent.length };
  }
  const retryMs = WINDOW_MS - (now - recent[0]);
  return { blocked: true, remaining: 0, retryInMinutes: Math.max(1, Math.ceil(retryMs / 60000)) };
}

export function registerFailedLogin() {
  const now = Date.now();
  const recent = readAttempts().filter((t) => now - t < WINDOW_MS);
  writeAttempts([...recent, now]);
}

export function clearLoginAttempts() {
  try {
    localStorage.removeItem(ATTEMPT_KEY);
  } catch {
    // ignore
  }
}