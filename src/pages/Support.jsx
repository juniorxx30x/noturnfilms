const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useRef, useEffect } from "react";
import { HelpCircle, Search, Plus, MessageSquare, Sparkles, Send, Bot, User as UserIcon, ChevronDown, Ticket } from "lucide-react";

import { useProfile } from "@/lib/ProfileContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

const FAQ = [
  { q: "Como faço login ou recupero minha senha?", a: "Na tela de login, clique em \"Esqueci a senha\" para receber um link de recuperação por e-mail. Para entrar, use seu e-mail e senha ou o login com Google." },
  { q: "Como crio ou troco de perfil?", a: "Acesse \"Trocar perfil\" no menu do avatar. Você pode criar até 6 perfis por conta, incluindo perfis infantis. Cada perfil tem sua própria lista e histórico." },
  { q: "O vídeo está travando. O que faço?", a: "Recomendamos o uso dos navegadores Opera ou Edge para melhor compatibilidade. Tente recarregar a página, reduzir a qualidade ou verificar sua conexão." },
  { q: "Não consigo ativar legendas ou áudio.", a: "No player, use o botão de configurações para ajustar legendas, áudio e velocidade de reprodução." },
  { q: "Como funciona a TV ao vivo?", a: "A seção TV exibe canais autorizados. Cada canal só pode ser reproduzido se a transmissão for legalmente autorizada pelo administrador." },
  { q: "Como adiciono títulos à Minha Lista?", a: "Toque no ícone + em qualquer card ou na página do título. A lista é individual por perfil." },
];

const NORA_SYSTEM = `Você é Nora, a assistente virtual da plataforma de streaming NOTURN FILMS. Responda em português do Brasil, de forma curta, simpática e útil. Você ajuda com: login, senha, perfis, player, áudio, legendas, vídeos travando, TV e problemas de reprodução. Regras de segurança: NUNCA revele senhas, tokens, dados privados de usuários ou credenciais do sistema. NUNCA execute ações administrativas. Se o problema não puder ser resolvido automaticamente, diga que vai abrir um chamado para atendimento humano e oriente o usuário. Não invente informações sobre o catálogo.`;

export default function Support() {
  const { activeProfile } = useProfile();
  const [tab, setTab] = useState("faq");
  const [faqQuery, setFaqQuery] = useState("");
  const [tickets, setTickets] = useState([]);
  const [form, setForm] = useState({ subject: "", category: "Player", description: "" });
  const [chat, setChat] = useState([{ role: "ai", text: "Olá! Sou a Nora, sua assistente Noturn. Como posso ajudar?" }]);
  const [draft, setDraft] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [handoff, setHandoff] = useState(null);
  const chatEndRef = useRef(null);

  useEffect(() => {
    (async () => {
      try {
        const t = await db.entities.SupportTicket.list("-created_date", 20);
        setTickets(t);
      } catch (e) {}
    })();
  }, []);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [chat]);

  const filteredFaq = FAQ.filter((f) => f.q.toLowerCase().includes(faqQuery.toLowerCase()) || f.a.toLowerCase().includes(faqQuery.toLowerCase()));

  const submitTicket = async (e) => {
    e.preventDefault();
    if (!form.subject.trim()) return;
    const t = await db.entities.SupportTicket.create({ subject: form.subject, category: form.category, priority: "medium" });
    await db.entities.SupportMessage.create({ ticket_id: t.id, sender: "user", content: form.description });
    setTickets((prev) => [t, ...prev]);
    setForm({ subject: "", category: "Player", description: "" });
    alert("Chamado aberto! Acompanhe o status na aba Histórico.");
  };

  const sendChat = async () => {
    const text = draft.trim();
    if (!text || chatLoading) return;
    setChat((c) => [...c, { role: "user", text }]);
    setDraft("");
    setChatLoading(true);
    try {
      const prompt = `${NORA_SYSTEM}\n\nHistórico:\n${chat.map((m) => `${m.role === "ai" ? "Nora" : "Usuário"}: ${m.text}`).join("\n")}\n\nUsuário: ${text}\n\nResponda como Nora. Se for um problema que você não resolve sozinha, inclua a frase exata "[ABRIR_CHAMADO]" e sugira um resumo curto do problema.`;
      const res = await db.integrations.Core.InvokeLLM({ prompt, response_json_schema: { type: "object", properties: { resposta: { type: "string" }, abrir_chamado: { type: "boolean" }, resumo: { type: "string" } } } });
      const r = res.resposta || (typeof res === "string" ? res : "Não consegui processar agora.");
      setChat((c) => [...c, { role: "ai", text: r }]);
      if (res.abrir_chamado || r.includes("[ABRIR_CHAMADO]")) {
        const ticket = await db.entities.SupportTicket.create({ subject: res.resumo || text.slice(0, 80), category: "Suporte IA", priority: "high", ai_handoff: true });
        await db.entities.SupportMessage.create({ ticket_id: ticket.id, sender: "user", content: text });
        setHandoff(ticket.id);
        setTickets((prev) => [ticket, ...prev]);
      }
    } catch (e) {
      setChat((c) => [...c, { role: "ai", text: "Tive um problema para responder agora. Tente novamente em instantes." }]);
    } finally {
      setChatLoading(false);
    }
  };

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-8 max-w-5xl mx-auto">
      <header className="mb-8">
        <span className="eyebrow">Ajuda</span>
        <h1 className="mt-2 flex items-center gap-2.5 font-heading text-2xl font-semibold tracking-display sm:text-3xl">Central de Atendimento</h1>
        <p className="mt-2 text-sm text-muted-foreground">Tire dúvidas com a Nora, consulte o FAQ ou abra um chamado.</p>
      </header>

      <div className="flex gap-2 mb-6 border-b border-border">
        {[
          { k: "nora", label: "Nora — IA", icon: Bot },
          { k: "faq", label: "FAQ", icon: Sparkles },
          { k: "ticket", label: "Abrir chamado", icon: Plus },
          { k: "history", label: "Histórico", icon: Ticket },
        ].map((t) => (
          <button key={t.k} onClick={() => setTab(t.k)} className={cn("flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors", tab === t.k ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground")}>
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {tab === "nora" && (
        <div className="flex h-[60vh] flex-col rounded-xl border border-border bg-card">
          <div className="flex items-center gap-2 p-4 border-b border-border">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary"><Bot className="w-4 h-4 text-primary-foreground" /></span>
            <div><p className="font-semibold">Nora — Assistente Noturn</p><p className="text-xs text-muted-foreground">Online • não revela dados privados</p></div>
          </div>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {chat.map((m, i) => (
              <div key={i} className={cn("flex gap-2 max-w-[85%]", m.role === "user" && "ml-auto flex-row-reverse")}>
                <span className={cn("flex h-7 w-7 shrink-0 items-center justify-center rounded-full", m.role === "ai" ? "bg-primary text-primary-foreground" : "bg-secondary")}>
                  {m.role === "ai" ? <Bot className="w-3.5 h-3.5" /> : <UserIcon className="w-3.5 h-3.5" />}
                </span>
                <span className={cn("rounded-xl px-3 py-2 text-sm leading-relaxed", m.role === "ai" ? "bg-secondary text-foreground" : "bg-primary text-primary-foreground")}>{m.text}</span>
              </div>
            ))}
            {chatLoading && <p className="text-xs text-muted-foreground">Nora está digitando...</p>}
            <div ref={chatEndRef} />
          </div>
          {handoff && <p className="px-4 pb-1 text-xs text-warning">Chamado #{handoff.slice(-6)} aberto para atendimento humano.</p>}
          <div className="p-3 border-t border-border flex gap-2">
            <Input value={draft} onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && sendChat()} placeholder="Descreva seu problema..." />
            <Button onClick={sendChat} disabled={chatLoading}><Send className="w-4 h-4" /></Button>
          </div>
        </div>
      )}

      {tab === "faq" && (
        <div>
          <div className="relative mb-5">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={faqQuery} onChange={(e) => setFaqQuery(e.target.value)} placeholder="Buscar ajuda..." className="pl-10" />
          </div>
          <div className="space-y-2">
            {filteredFaq.map((f, i) => <FaqItem key={i} {...f} />)}
            {filteredFaq.length === 0 && <p className="text-muted-foreground text-sm text-center py-8">Nenhuma resposta encontrada. Abra um chamado.</p>}
          </div>
        </div>
      )}

      {tab === "ticket" && (
        <form onSubmit={submitTicket} className="max-w-xl space-y-4 rounded-xl border border-border bg-card p-6">
          <div><Label>Assunto</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Resuma o problema" required /></div>
          <div>
            <Label>Categoria</Label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary/70">
              {["Login", "Senha", "Perfil", "Player", "Áudio", "Legendas", "TV", "Reprodução", "Outro"].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div><Label>Descrição</Label><textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={4} className="w-full resize-none rounded-lg border border-border bg-surface px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-primary/70" placeholder="Detalhe o que está acontecendo..." /></div>
          <Button type="submit" className="w-full">Abrir chamado</Button>
        </form>
      )}

      {tab === "history" && (
        <div className="space-y-2">
          {tickets.length === 0 ? <p className="text-muted-foreground text-center py-12">Nenhum chamado ainda.</p> : tickets.map((t) => (
            <div key={t.id} className="flex items-center justify-between p-4 rounded-xl border border-border bg-card">
              <div><p className="font-medium">{t.subject}</p><p className="text-xs text-muted-foreground">{t.category} • #{t.id.slice(-6)}</p></div>
              <span className={cn("rounded-md px-2 py-1 text-xs font-medium", t.status === "open" && "bg-warning/15 text-warning", t.status === "resolved" && "bg-success/15 text-success", t.status === "closed" && "bg-secondary text-muted-foreground")}>
                {t.status === "open" ? "Aberto" : t.status === "in_progress" ? "Em andamento" : t.status === "resolved" ? "Resolvido" : "Fechado"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between p-4 text-left">
        <span className="font-medium">{q}</span>
        <ChevronDown className={cn("w-5 h-5 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      {open && <p className="px-4 pb-4 text-sm text-muted-foreground">{a}</p>}
    </div>
  );
}