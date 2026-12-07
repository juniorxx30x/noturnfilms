const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Security event sink. Anonymous callers must be able to report a failed sign-in,
// so this endpoint accepts unauthenticated writes — but only allowlisted event
// names, clipped and control-character-stripped fields, and a bounded rate.
// It never accepts or stores credentials.

const ALLOWED_EVENTS = new Set([
  'auth.login_failed',
  'auth.login_success',
  'auth.logout',
  'auth.idle_timeout',
  'auth.throttled',
  'security.tamper',
  'admin.action',
]);

const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 10;
const buckets = new Map();

function clip(value, max) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .slice(0, max)
    .trim();
}

function allow(key) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || now - bucket.start > WINDOW_MS) {
    if (buckets.size > 5000) buckets.clear();
    buckets.set(key, { start: now, count: 1 });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= MAX_PER_WINDOW;
}

export default async function (req) {
  try {
    if (req.method !== 'POST') {
      return Response.json({ error: 'Method not allowed' }, { status: 405 });
    }

    const body = await req.json().catch(() => ({}));
    const event = clip(body.event, 60);
    if (!ALLOWED_EVENTS.has(event)) {
      return Response.json({ error: 'Unknown event' }, { status: 400 });
    }

    const base44 = createClientFromRequest(req);
    const user = await db.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));

    const key = user?.id || 'anonymous';
    if (!allow(key)) {
      return Response.json({ ok: false, throttled: true }, { status: 429 });
    }

    await db.asServiceRole.entities.AdminLog.create({
      admin_id: user?.id || 'anonymous',
      admin_email: clip(user?.email, 120) || 'anonymous',
      action: event,
      entity_type: 'Security',
      entity_id: clip(body.reference, 64),
      details: clip(body.details, 300),
    });

    return Response.json({ ok: true });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}