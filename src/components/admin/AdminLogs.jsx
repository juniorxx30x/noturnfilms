const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Activity, Search } from "lucide-react";

import { Input } from "@/components/ui/input";

export default function AdminLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const list = await db.entities.AdminLog.list("-created_date", 100);
        setLogs(list);
      } catch (e) {} finally { setLoading(false); }
    })();
  }, []);

  const filtered = logs.filter((l) => {
    const q = search.toLowerCase();
    return !q || (l.action || "").toLowerCase().includes(q) || (l.admin_email || "").toLowerCase().includes(q) || (l.entity_type || "").toLowerCase().includes(q);
  });

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-semibold flex items-center gap-2"><Activity className="w-5 h-5 text-primary" /> Logs do sistema ({filtered.length})</h3>
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar nos logs..." className="pl-9" />
      </div>

      {loading ? (
        <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          <p>Nenhum log encontrado.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card divide-y divide-border overflow-hidden">
          {filtered.map((l) => (
            <div key={l.id} className="p-3 flex items-center justify-between gap-3 text-sm">
              <div className="min-w-0">
                <span className="font-medium">{l.action}</span>
                {l.entity_type && <span className="text-muted-foreground"> • {l.entity_type}</span>}
                {l.details && <p className="text-xs text-muted-foreground truncate mt-0.5">{l.details}</p>}
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-muted-foreground">{l.admin_email}</p>
                <p className="text-[10px] text-muted-foreground">{new Date(l.created_date).toLocaleString("pt-BR")}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}