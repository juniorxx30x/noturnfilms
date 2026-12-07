const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";

import { LifeBuoy, Send, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

const STATUS = [
  { id: "all", label: "Todos" },
  { id: "open", label: "Abertos" },
  { id: "in_progress", label: "Em andamento" },
  { id: "resolved", label: "Resolvidos" },
  { id: "closed", label: "Encerrados" },
];

const CATEGORY = {
  player: "Player",
  conta: "Conta",
  acesso: "Acesso",
  catalogo: "Catálogo",
  sugestao: "Sugestão",
  outros: "Outros",
};

const statusStyle = {
  open: "bg-warning/15 text-warning border-warning/30",
  in_progress: "bg-primary/15 text-primary border-primary/30",
  resolved: "bg-success/15 text-success border-success/30",
  closed: "bg-secondary text-muted-foreground border-border",
};

export default function AdminTickets() {
  const [tickets, setTickets] = useState([]);
  const [users, setUsers] = useState({});
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [filter, setFilter] = useState("all");

  const load = async () => {
    const list = await db.entities.SupportTicket.list("-created_date", 100).catch(() => []);
    setTickets(list);
    setLoading(false);
  };

  useEffect(() => {
    load();
    db.entities.User.list()
      .then((list) => {
        const map = {};
        list.forEach((u) => { map[u.id] = u.email || u.full_name || u.id; });
        setUsers(map);
      })
      .catch(() => {});
  }, []);

  const openTicket = async (ticket) => {
    setSelected(ticket);
    const list = await db.entities.SupportMessage.filter({ ticket_id: ticket.id }, "created_date", 200).catch(() => []);
    setMessages(list);
  };

  const updateStatus = async (ticket, status) => {
    await db.entities.SupportTicket.update(ticket.id, { status });
    setTickets((prev) => prev.map((t) => (t.id === ticket.id ? { ...t, status } : t)));
    if (selected?.id === ticket.id) setSelected({ ...selected, status });
  };

  const sendReply = async () => {
    const content = reply.trim();
    if (!content || !selected) return;
    setSending(true);
    try {
      const created = await db.entities.SupportMessage.create({
        ticket_id: selected.id,
        sender: "agent",
        content,
      });
      setMessages((prev) => [...prev, created]);
      setReply("");
      if (selected.status === "open") await updateStatus(selected, "in_progress");
      toast({ title: "Resposta enviada" });
    } catch (e) {
      toast({ title: "Não foi possível responder", description: String(e.message || e) });
    } finally {
      setSending(false);
    }
  };

  const visible = filter === "all" ? tickets : tickets.filter((t) => t.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {STATUS.map((s) => (
          <button
            key={s.id}
            onClick={() => setFilter(s.id)}
            className={cn(
              "rounded-full border px-3 py-1 text-[12px] font-medium transition-colors",
              filter === s.id ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground hover:text-foreground"
            )}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
        <div className="max-h-[65vh] space-y-2 overflow-y-auto rounded-xl border border-border bg-card p-2">
          {loading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground"><Loader2 className="h-5 w-5 animate-spin" /></div>
          ) : visible.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">Nenhum chamado aqui.</p>
          ) : (
            visible.map((t) => (
              <button
                key={t.id}
                onClick={() => openTicket(t)}
                className={cn(
                  "w-full rounded-lg border p-3 text-left transition-colors",
                  selected?.id === t.id ? "border-primary/50 bg-primary/5" : "border-transparent hover:bg-secondary"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 truncate text-[13px] font-medium">{t.subject}</p>
                  <span className={cn("shrink-0 rounded-full border px-1.5 py-0.5 text-[10px]", statusStyle[t.status] || statusStyle.closed)}>
                    {STATUS.find((s) => s.id === t.status)?.label || t.status}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-muted-foreground">
                  {CATEGORY[t.category] || t.category || "Outros"} • {users[t.created_by_id] || "usuário"}
                </p>
              </button>
            ))
          )}
        </div>

        <div className="rounded-xl border border-border bg-card">
          {!selected ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
              <LifeBuoy className="mb-2 h-8 w-8" />
              <p className="text-sm">Selecione um chamado para ver a conversa.</p>
            </div>
          ) : (
            <div className="flex h-full max-h-[65vh] flex-col">
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border p-4">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{selected.subject}</p>
                  <p className="mt-0.5 text-[11.5px] text-muted-foreground">
                    {CATEGORY[selected.category] || selected.category} • {users[selected.created_by_id] || "usuário"} •{" "}
                    {new Date(selected.created_date).toLocaleString("pt-BR")}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {selected.status !== "resolved" && (
                    <Button size="sm" variant="outline" onClick={() => updateStatus(selected, "resolved")}>
                      <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" /> Resolver
                    </Button>
                  )}
                  {selected.status !== "closed" && (
                    <Button size="sm" variant="outline" onClick={() => updateStatus(selected, "closed")}>Encerrar</Button>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-2 overflow-y-auto p-4">
                {messages.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Sem mensagens neste chamado.</p>
                ) : (
                  messages.map((m) => (
                    <div key={m.id} className={cn("flex", m.sender === "agent" ? "justify-end" : "justify-start")}>
                      <div
                        className={cn(
                          "max-w-[80%] rounded-xl px-3 py-2 text-[12.5px] leading-relaxed",
                          m.sender === "agent" ? "bg-primary text-primary-foreground" : "border border-border bg-surface"
                        )}
                      >
                        {m.content}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-end gap-2 border-t border-border p-3">
                <textarea
                  value={reply}
                  onChange={(e) => setReply(e.target.value)}
                  rows={2}
                  placeholder="Responder ao usuário…"
                  className="min-h-[44px] flex-1 resize-none rounded-lg border border-input bg-transparent px-3 py-2 text-[13px] outline-none focus:border-primary/60"
                />
                <Button onClick={sendReply} disabled={sending || !reply.trim()}>
                  {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}