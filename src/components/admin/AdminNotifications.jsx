const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Send, Bell, Trash2 } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import AdminPush from "./AdminPush";

export default function AdminNotifications() {
  const [form, setForm] = useState({ title: "", message: "", type: "info", link: "" });
  const [pushApp, setPushApp] = useState(true);
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const list = await db.entities.Notification.filter({ is_broadcast: true }, "-created_date", 20);
      setHistory(list);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const send = async () => {
    if (!form.title || !form.message) { toast({ title: "Título e mensagem são obrigatórios" }); return; }
    setSending(true);
    try {
      await db.entities.Notification.create({
        ...form,
        is_broadcast: true,
        read: false,
      });
      let pushSent = false;
      if (pushApp) {
        try {
          const res = await db.functions.invoke("webtoappPush", {
            title: form.title,
            message: form.message,
            url_to_open: form.link ? new URL(form.link, window.location.origin).href : undefined,
          });
          pushSent = !res.data?.error;
        } catch (e) {
          pushSent = false;
        }
      }
      toast({
        title: pushSent ? "Aviso e push enviados!" : "Notificação enviada!",
        description: pushApp && !pushSent ? "O aviso foi criado, mas o push para o app falhou." : undefined,
      });
      setForm({ title: "", message: "", type: "info", link: "" });
      load();
    } catch (e) {
      toast({ title: "Erro ao enviar", description: String(e.message || e) });
    } finally { setSending(false); }
  };

  const remove = async (id) => {
    if (!confirm("Excluir esta notificação?")) return;
    try {
      await db.entities.Notification.delete(id);
      load();
    } catch (e) {}
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h3 className="font-semibold flex items-center gap-2"><Send className="w-5 h-5 text-primary" /> Enviar notificação</h3>
        <p className="text-sm text-muted-foreground">Envia uma notificação para todos os usuários do site e app.</p>
        <div>
          <Label className="mb-1.5 block">Título *</Label>
          <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Novo filme adicionado!" />
        </div>
        <div>
          <Label className="mb-1.5 block">Mensagem *</Label>
          <textarea
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            rows={3}
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            placeholder="Confira o novo filme disponível..."
          />
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label className="mb-1.5 block">Tipo</Label>
            <select value={form.type} onChange={(e) => set("type", e.target.value)} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
              <option value="info">Informação</option>
              <option value="success">Sucesso</option>
              <option value="warning">Aviso</option>
              <option value="promo">Promoção</option>
            </select>
          </div>
          <div>
            <Label className="mb-1.5 block">Link (opcional)</Label>
            <Input value={form.link} onChange={(e) => set("link", e.target.value)} placeholder="/filme/123" />
          </div>
        </div>
        <label className="flex items-center gap-3 cursor-pointer">
          <input type="checkbox" checked={pushApp} onChange={(e) => setPushApp(e.target.checked)} className="w-4 h-4" />
          <span className="text-sm">Enviar também como push para o app</span>
        </label>
        <Button onClick={send} disabled={sending} className="bg-primary">
          {sending ? "Enviando..." : <><Send className="w-4 h-4 mr-2" /> Enviar notificação</>}
        </Button>
      </div>

      <AdminPush />

      <div>
        <h3 className="text-lg font-semibold mb-3 flex items-center gap-2"><Bell className="w-5 h-5 text-primary" /> Notificações enviadas ({history.length})</h3>
        {loading ? (
          <div className="h-32 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>
        ) : history.length === 0 ? (
          <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
            <p>Nenhuma notificação enviada ainda.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((n) => (
              <div key={n.id} className="rounded-xl border border-border bg-card p-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-medium text-sm">{n.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{n.message}</p>
                  <p className="text-[10px] text-muted-foreground mt-1">{new Date(n.created_date).toLocaleString("pt-BR")}</p>
                </div>
                <button onClick={() => remove(n.id)} className="p-1.5 rounded-lg bg-secondary hover:bg-destructive/20 hover:text-destructive shrink-0">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}