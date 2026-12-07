const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Bell, Check, Trash2, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";

import { toast } from "@/components/ui/use-toast";

export default function Notificacoes() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const list = await db.entities.Notification.list("-created_date", 50);
      setNotifications(list);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const markRead = async (id) => {
    try {
      await db.entities.Notification.update(id, { read: true });
      setNotifications((prev) => prev.map((n) => n.id === id ? { ...n, read: true } : n));
    } catch (e) {}
  };

  const markAllRead = async () => {
    try {
      const unread = notifications.filter((n) => !n.read);
      if (unread.length === 0) return;
      await db.entities.Notification.bulkUpdate(unread.map((n) => ({ id: n.id, read: true })));
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      toast({ title: "Todas marcadas como lidas" });
    } catch (e) {}
  };

  const remove = async (id) => {
    try {
      await db.entities.Notification.delete(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (e) {}
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
      <header className="mb-6 flex items-center justify-between gap-4">
        <h1 className="font-heading text-2xl font-semibold tracking-display sm:text-3xl">Notificações</h1>
        {notifications.some((n) => !n.read) && (
          <button onClick={markAllRead} className="text-sm text-primary hover:underline">Marcar todas como lidas</button>
        )}
      </header>

      {loading ? (
        <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-20">
          <Bell className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Nenhuma notificação ainda.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div key={n.id} className={`rounded-xl border bg-card p-4 flex items-start gap-3 ${!n.read ? "border-primary/40" : "border-border"}`}>
              <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${!n.read ? "bg-primary/20 text-primary" : "bg-secondary text-muted-foreground"}`}>
                <Bell className="w-4 h-4" />
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-medium text-sm">{n.title}</p>
                  {!n.read && <span className="w-2 h-2 rounded-full bg-primary shrink-0" />}
                </div>
                <p className="text-sm text-muted-foreground mt-0.5">{n.message}</p>
                <p className="text-[10px] text-muted-foreground mt-1">{new Date(n.created_date).toLocaleString("pt-BR")}</p>
                {n.link && (
                  <Link to={n.link} className="text-xs text-primary hover:underline mt-1 inline-flex items-center gap-1">
                    Abrir <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>
              <div className="flex gap-1 shrink-0">
                {!n.read && (
                  <button onClick={() => markRead(n.id)} className="p-1.5 rounded-lg bg-secondary hover:bg-secondary/80" aria-label="Marcar como lida">
                    <Check className="w-3.5 h-3.5" />
                  </button>
                )}
                <button onClick={() => remove(n.id)} className="p-1.5 rounded-lg bg-secondary hover:bg-destructive/20 hover:text-destructive" aria-label="Excluir">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}