const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { tmdbGet } from '../../shared/tmdb.ts';

const ALLOWED = /^\/(trending|movie|tv|discover|search|genre|find|configuration)\/[A-Za-z0-9/_.-]*$/;

const STATUS_BY_KIND = {
  unauthorized: 401,
  rate_limited: 429,
  not_found: 404,
  unavailable: 503,
  missing_token: 503,
  bad_request: 400,
};

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await db.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized', kind: 'session' }, { status: 401 });

    const body = await req.json().catch(() => ({}));
    const path = String(body.path || '');
    if (!ALLOWED.test(path)) return Response.json({ error: 'Caminho não permitido', kind: 'bad_request' }, { status: 400 });

    const params = {};
    const incoming = body.params && typeof body.params === 'object' ? body.params : {};
    for (const [k, v] of Object.entries(incoming).slice(0, 12)) {
      if (/^[a-zA-Z_]{1,32}$/.test(k) && (typeof v === 'string' || typeof v === 'number')) {
        params[k] = String(v).slice(0, 200);
      }
    }

    const data = await tmdbGet(path, params);
    return Response.json({ data });
  } catch (error) {
    const kind = error.kind || 'unavailable';
    return Response.json(
      { error: error.message, kind },
      { status: STATUS_BY_KIND[kind] || 502 }
    );
  }
}