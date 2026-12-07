const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";

import { Trash2, X, Brain, MessageSquareOff } from "lucide-react";
import { toast } from "@/components/ui/use-toast";

const KIND_LABEL = {
  favorite_genre: "Gênero favorito",
  disliked_genre: "Gênero evitado",
  liked_title: "Título curtido",
  disliked_title: "Título evitado",
  preference: "Preferência",
  note: "Anotação",
};

export default function MemoryPanel({ memoryOn, onToggleMemory, onClose }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [clearing, setClearing] = useState(false);

  const load = async () => {
    const list = await db.entities.AiMemory.list("-weight", 100).catch(() => []);
    setItems(list);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const removeOne = async (id) => {
    await db.entities.AiMemory.delete(id);
    setItems((prev) => prev.filter((i) => i.id !== id));
  };

  const clearMemory = async () => {
    if (!items.length) return;
    await db.entities.AiMemory.deleteMany({ id: { $in: items.map((i) => i.id) } });
    setItems([]);
    toast({ title: "Memória apagada" });
  };

  const clearConversations = async () => {
    setClearing(true);
    try {
      const convs = await db.entities.AiConversation.list("-created_date", 100);
      for (const conv of convs) {
        await db.entities.AiMessage.deleteMany({ conversation_id: conv.id });
        await db.entities.AiConversation.delete(conv.id);
      }
      toast({ title: "Histórico de conversas apagado" });
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="absolute inset-0 z-20 flex flex-col bg-background/98 backdrop-blur-sm animate-fade-in">
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="flex items-center gap-2 text-sm font-semibold"><Brain className="h-4 w-4 text-primary" /> Memória da Luna</p>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground" aria-label="Fechar"><X className="h-4 w-4" /></button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        <label className="mb-4 flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3">
          <input type="checkbox" checked={memoryOn} onChange={onToggleMemory} className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]" />
          <span>
            <span className="block text-[13px] font-medium">Memória ativa</span>
            <span className="block text-[11px] leading-snug text-muted-foreground">
              Quando ativa, a Luna lembra seus gostos para recomendar melhor. Desligada, nada novo é salvo.
            </span>
          </span>
        </label>

        <p className="mb-2 text-[11px] font-medium uppercase tracking-label text-muted-foreground">O que está guardado</p>
        {loading ? (
          <p className="text-xs text-muted-foreground">Carregando…</p>
        ) : items.length === 0 ? (
          <p className="text-xs text-muted-foreground">Nada guardado ainda.</p>
        ) : (
          <ul className="space-y-1.5">
            {items.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-1.5">
                <div className="min-w-0">
                  <p className="truncate text-[12.5px]">{m.label}</p>
                  <p className="text-[10.5px] text-muted-foreground">{KIND_LABEL[m.kind] || m.kind} · peso {m.weight || 1}</p>
                </div>
                <button onClick={() => removeOne(m.id)} className="shrink-0 text-muted-foreground hover:text-destructive" aria-label={`Apagar ${m.label}`}>
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-2 border-t border-border p-3">
        <button
          onClick={clearMemory}
          disabled={!items.length}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border py-2 text-xs font-medium transition-colors hover:bg-secondary disabled:opacity-40"
        >
          <Trash2 className="h-3.5 w-3.5" /> Apagar toda a memória
        </button>
        <button
          onClick={clearConversations}
          disabled={clearing}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-border py-2 text-xs font-medium transition-colors hover:bg-secondary disabled:opacity-40"
        >
          <MessageSquareOff className="h-3.5 w-3.5" /> {clearing ? "Apagando…" : "Apagar histórico de conversas"}
        </button>
      </div>
    </div>
  );
}