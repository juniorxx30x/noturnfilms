const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from "react";
import { Smartphone, Send } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

export default function AdminPush() {
  const [form, setForm] = useState({ title: "", message: "", url: "" });
  const [sending, setSending] = useState(false);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const send = async () => {
    if (!form.title.trim()) {
      toast({ title: "Informe o título do push" });
      return;
    }
    setSending(true);
    try {
      const res = await db.functions.invoke("webtoappPush", {
        title: form.title,
        message: form.message,
        url_to_open: form.url ? new URL(form.url, window.location.origin).href : undefined,
      });
      if (res.data?.error) throw new Error(res.data.error);
      toast({ title: "Push enviado para o app" });
      setForm({ title: "", message: "", url: "" });
    } catch (e) {
      toast({ title: "Falha ao enviar push", description: String(e.message || e) });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="rounded-xl border border-border bg-card p-5 space-y-4">
      <h3 className="font-semibold flex items-center gap-2">
        <Smartphone className="w-5 h-5 text-primary" /> Push direto no app
      </h3>
      <p className="text-sm text-muted-foreground">
        Envia uma notificação só para quem instalou o app Android/iOS, sem criar aviso no site.
      </p>
      <div>
        <Label className="mb-1.5 block">Título *</Label>
        <Input value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="Estreia hoje às 21h" />
      </div>
      <div>
        <Label className="mb-1.5 block">Mensagem</Label>
        <textarea
          value={form.message}
          onChange={(e) => set("message", e.target.value)}
          rows={2}
          className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
          placeholder="Toque para ver o catálogo completo."
        />
      </div>
      <div>
        <Label className="mb-1.5 block">Link ao tocar (opcional)</Label>
        <Input value={form.url} onChange={(e) => set("url", e.target.value)} placeholder="/filme/123" />
      </div>
      <Button onClick={send} disabled={sending} className="bg-primary">
        {sending ? "Enviando..." : <><Send className="w-4 h-4 mr-2" /> Enviar push</>}
      </Button>
    </div>
  );
}