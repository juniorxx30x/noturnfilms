const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { ShieldAlert, ShieldCheck, Download, RefreshCw, Activity } from "lucide-react";

import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

const LABELS = {
  "auth.login_failed": "Falha de login",
  "auth.login_success": "Login bem-sucedido",
  "auth.logout": "Logout",
  "auth.idle_timeout": "Sessão encerrada por inatividade",
  "auth.throttled": "Tentativas bloqueadas",
  "security.tamper": "Parâmetro inválido",
  "admin.action": "Ação administrativa",
};

const DANGER = new Set(["auth.login_failed", "auth.throttled", "security.tamper"]);

export default function AdminSecurity() {
  const [events, setEvents] = useState([]);
  const [failed24h, setFailed24h] = useState(null);
  const [loading, setLoading] = useState(true);
  const [backingUp, setBackingUp] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const [list, failed] = await Promise.all([
        db.entities.AdminLog.filter({ entity_type: "Security" }, "-created_date", 100).catch(() => []),
        db.entities.AdminLog.count({
          entity_type: "Security",
          action: "auth.login_failed",
          created_date: { $gte: since },
        }).catch(() => null),
      ]);
      setEvents(list);
      setFailed24h(failed);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const downloadBackup = async () => {
    setBackingUp(true);
    try {
      const response = await db.functions.invoke("exportBackup", {});
      const blob = new Blob([JSON.stringify(response.data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `backup-noturnfilms-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast({ title: "Backup gerado", description: "Guarde o arquivo em local seguro." });
    } catch (e) {
      toast({ title: "Não foi possível gerar o backup", description: String(e.message || e) });
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <ShieldAlert className="w-5 h-5 text-warning mb-2" />
          <p className="text-2xl font-bold">{failed24h ?? "—"}</p>
          <p className="text-xs text-muted-foreground">Falhas de login (24h)</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <ShieldCheck className="w-5 h-5 text-success mb-2" />
          <p className="text-2xl font-bold">{events.length}</p>
          <p className="text-xs text-muted-foreground">Eventos de segurança registrados</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4 flex flex-col">
          <Download className="w-5 h-5 text-primary mb-2" />
          <Button onClick={downloadBackup} disabled={backingUp} size="sm" className="mt-auto">
            {backingUp ? "Gerando…" : "Baixar backup"}
          </Button>
          <p className="text-xs text-muted-foreground mt-2">Exporta os dados em JSON</p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold flex items-center gap-2">
            <Activity className="w-5 h-5 text-primary" /> Eventos recentes
          </h3>
          <button onClick={load} className="text-sm text-muted-foreground hover:text-foreground inline-flex items-center gap-1">
            <RefreshCw className="w-4 h-4" /> Atualizar
          </button>
        </div>

        {loading ? (
          <div className="h-32 flex items-center justify-center">
            <div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" />
          </div>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Nenhum evento de segurança registrado ainda.</p>
        ) : (
          <div className="divide-y divide-border">
            {events.map((event) => (
              <div key={event.id} className="py-2.5 flex items-start justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <p className={`font-medium ${DANGER.has(event.action) ? "text-warning" : ""}`}>
                    {LABELS[event.action] || event.action}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {event.admin_email}
                    {event.details ? ` • ${event.details}` : ""}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">
                  {new Date(event.created_date).toLocaleString("pt-BR")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}