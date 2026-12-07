const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

// Admin-only JSON export of the app's data, used as an on-demand backup and as
// the source for restoring after an incident. Paginated and row-capped so one
// call stays inside the worker limits.

const ENTITIES = [
  'SiteSettings',
  'Movie',
  'Series',
  'Season',
  'Episode',
  'Channel',
  'Program',
  'Genre',
  'HomeSection',
  'Notification',
  'Profile',
  'Favorite',
  'WatchHistory',
  'Rating',
  'SupportTicket',
  'SupportMessage',
  'AdminLog',
];

const PAGE_SIZE = 200;
const MAX_ROWS = 2000;

export default async function (req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await db.auth
      .me()
      .catch((e) => (e.status === 401 ? null : Promise.reject(e)));
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });

    const backup = {
      generated_at: new Date().toISOString(),
      generated_by: user.email,
      app: 'noturnfilms',
      entities: {},
    };

    for (const name of ENTITIES) {
      const store = db.asServiceRole.entities[name];
      if (!store) continue;

      const rows = [];
      let cursor = null;
      let pages = 0;

      do {
        const page = await store.list({ limit: PAGE_SIZE, ...(cursor ? { cursor } : {}) });
        const items = Array.isArray(page) ? page : page.items || [];
        rows.push(...items);
        cursor = Array.isArray(page) ? null : page.next_cursor || null;
        pages += 1;
      } while (cursor && rows.length < MAX_ROWS && pages < 20);

      backup.entities[name] = { count: rows.length, truncated: Boolean(cursor), rows };
    }

    return Response.json(backup);
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}