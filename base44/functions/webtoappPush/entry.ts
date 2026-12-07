const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';
import { secrets } from "base44:runtime";

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await db.auth.me().catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const body = await req.json().catch(() => ({}));
    const title = String(body.title || '').trim();
    if (!title) return Response.json({ error: 'Título é obrigatório' }, { status: 400 });

    const key = secrets.get("WEBTOAPP_API_KEY");
    if (!key) return Response.json({ error: 'WEBTOAPP_API_KEY não configurada' }, { status: 500 });

    const payload = { title };
    if (body.message) payload.message = String(body.message);
    if (body.url_to_open) payload.url_to_open = String(body.url_to_open);
    if (body.image_url) payload.image_url = String(body.image_url);

    const res = await fetch('https://webtoapp.design/api/global_push_notifications?key=' + encodeURIComponent(key), {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15000),
    });

    const text = await res.text();
    let data = text;
    try { data = JSON.parse(text); } catch { /* resposta não é JSON */ }

    if (!res.ok) {
      return Response.json({ error: 'Falha no envio do push', status: res.status, details: data }, { status: 502 });
    }
    return Response.json({ ok: true, result: data });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}