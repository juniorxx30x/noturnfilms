const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useRef, useState } from "react";

import {
  Sparkles, Send, Square, Plus, History, Mic, Volume2, VolumeX, PhoneOff, Brain, X,
} from "lucide-react";
import useVoice from "@/lib/useVoice";
import RecommendationCard from "./RecommendationCard";
import MemoryPanel from "./MemoryPanel";
import { cn } from "@/lib/utils";

const MEM_KEY = "noturn_ai_memory";
const SUGGESTIONS = [
  "Quero rir hoje, me indica algo leve",
  "Algo parecido com Vingadores",
  "Uma série curta pra maratonar",
  "Um filme que me faça chorar",
];

export default function AssistantPanel({ onClose }) {
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [convId, setConvId] = useState(null);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showMemory, setShowMemory] = useState(false);
  const [voiceMode, setVoiceMode] = useState(false);
  const [memoryOn, setMemoryOn] = useState(() => localStorage.getItem(MEM_KEY) !== "off");
  const runRef = useRef(0);
  const endRef = useRef(null);
  const voice = useVoice();

  const loadConversations = async () => {
    const list = await db.entities.AiConversation.list("-last_message_at", 20).catch(() => []);
    setConversations(list);
  };

  useEffect(() => { loadConversations(); }, []);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages, busy]);

  const toggleMemory = () => {
    const next = !memoryOn;
    setMemoryOn(next);
    localStorage.setItem(MEM_KEY, next ? "on" : "off");
  };

  const send = async (raw) => {
    const content = String(raw ?? input).trim();
    if (!content || busy) return;
    const myRun = ++runRef.current;
    setInput("");
    setBusy(true);
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: "user", content }]);
    try {
      const res = await db.functions.invoke("noturnAi", {
        conversation_id: convId,
        message: content,
        memory_enabled: memoryOn,
      });
      if (myRun !== runRef.current) return;
      const data = res?.data || {};
      if (data.error) throw new Error(data.error);
      if (data.conversation_id) setConvId(data.conversation_id);
      const reply = data.message?.content || "";
      setMessages((prev) => [
        ...prev,
        {
          id: data.message?.id || `a-${Date.now()}`,
          role: "assistant",
          content: reply,
          recommendations: data.recommendations || [],
          ticketId: data.ticket_id,
        },
      ]);
      if (voiceMode) voice.speak(reply);
      loadConversations();
    } catch (err) {
      if (myRun !== runRef.current) return;
      const text = err?.response?.data?.error || err?.message || "Não consegui responder agora.";
      setMessages((prev) => [...prev, { id: `e-${Date.now()}`, role: "assistant", content: text, error: true }]);
    } finally {
      if (myRun === runRef.current) setBusy(false);
    }
  };

  const stop = () => {
    runRef.current += 1;
    setBusy(false);
    voice.cancel();
    setMessages((prev) => [...prev, { id: `s-${Date.now()}`, role: "assistant", content: "Resposta interrompida.", muted: true }]);
  };

  const newChat = () => {
    runRef.current += 1;
    setBusy(false);
    setMessages([]);
    setConvId(null);
    setShowHistory(false);
    voice.cancel();
  };

  const openConversation = async (conv) => {
    runRef.current += 1;
    setBusy(false);
    setConvId(conv.id);
    setShowHistory(false);
    const list = await db.entities.AiMessage.filter({ conversation_id: conv.id }, "created_date", 200).catch(() => []);
    setMessages(
      list.map((m) => {
        let recs = [];
        if (m.recommendations_json) {
          try { recs = JSON.parse(m.recommendations_json); } catch { recs = []; }
        }
        return { id: m.id, role: m.role, content: m.content, recommendations: recs };
      })
    );
  };

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-card">
      {/* Cabeçalho */}
      <header className="flex items-center gap-3 border-b border-border px-4 py-3">
        <span className="relative flex h-9 w-9 items-center justify-center rounded-full bg-primary/15">
          <Sparkles className="h-4.5 w-4.5 text-primary" />
          <span className={cn("absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card", voice.speaking ? "bg-warning animate-pulse" : "bg-success")} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold leading-tight">Luna</p>
          <p className="truncate text-[11px] text-muted-foreground">
            {voice.listening ? "Ouvindo você…" : voice.speaking ? "Falando…" : busy ? "Pensando…" : "Assistente do Noturn Films"}
          </p>
        </div>
        <div className="flex items-center gap-0.5">
          <button onClick={() => setShowHistory((v) => !v)} className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground" aria-label="Histórico">
            <History className="h-4 w-4" />
          </button>
          <button onClick={() => setShowMemory(true)} className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground" aria-label="Memória">
            <Brain className="h-4 w-4" />
          </button>
          <button onClick={newChat} className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground" aria-label="Nova conversa">
            <Plus className="h-4 w-4" />
          </button>
          {onClose && (
            <button onClick={onClose} className="rounded-md p-2 text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground" aria-label="Fechar">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Histórico */}
      {showHistory && (
        <div className="max-h-52 overflow-y-auto border-b border-border bg-surface/60 animate-fade-in">
          {conversations.length === 0 ? (
            <p className="px-4 py-3 text-xs text-muted-foreground">Nenhuma conversa ainda.</p>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                onClick={() => openConversation(c)}
                className={cn(
                  "flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-[12.5px] transition-colors hover:bg-secondary",
                  convId === c.id && "bg-secondary/70"
                )}
              >
                <span className="truncate">{c.title}</span>
                <span className="shrink-0 text-[10px] text-muted-foreground">{c.message_count || 0} msg</span>
              </button>
            ))
          )}
        </div>
      )}

      {/* Conversa */}
      <div className="flex-1 space-y-3 overflow-y-auto px-3 py-4">
        {messages.length === 0 && (
          <div className="animate-fade-in">
            <div className="mb-3 rounded-2xl border border-border bg-surface p-3.5">
              <p className="text-[13.5px] leading-relaxed">
                Oi! Sou a <strong>Luna</strong> 👋 — conheço o catálogo do Noturn Films de cor. Me diz seu humor,
                um filme que você amou ou só “não sei o que ver” que eu resolvo.
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  onClick={() => send(s)}
                  className="rounded-full border border-border px-3 py-1.5 text-[11.5px] text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div key={m.id} className={cn("flex animate-slide-up", m.role === "user" ? "justify-end" : "justify-start")}>
            <div className={cn("max-w-[88%] space-y-2", m.role === "user" && "items-end")}>
              <div
                className={cn(
                  "rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed",
                  m.role === "user"
                    ? "rounded-br-md bg-primary text-primary-foreground"
                    : m.error
                      ? "rounded-bl-md border border-destructive/40 bg-destructive/10 text-foreground"
                      : "rounded-bl-md border border-border bg-surface text-foreground"
                )}
              >
                {m.content}
                {m.ticketId && (
                  <p className="mt-1.5 text-[11px] text-muted-foreground">Protocolo #{String(m.ticketId).slice(-6)}</p>
                )}
              </div>

              {m.role === "assistant" && !m.muted && !m.error && (
                <button
                  onClick={() => voice.speak(m.content)}
                  className="inline-flex items-center gap-1 px-1 text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
                >
                  <Volume2 className="h-3 w-3" /> ouvir
                </button>
              )}

              {m.recommendations?.length > 0 && (
                <div className="space-y-2">
                  {m.recommendations.map((rec) => (
                    <RecommendationCard key={`${rec.type}-${rec.id}`} item={rec} />
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="flex justify-start">
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-md border border-border bg-surface px-3.5 py-3">
              {[0, 150, 300].map((delay) => (
                <span
                  key={delay}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary"
                  style={{ animationDelay: `${delay}ms` }}
                />
              ))}
            </div>
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-border p-2.5">
        <div className="flex items-end gap-1.5">
          <button
            onClick={() => (voice.listening ? voice.stopListening() : voice.start((text) => send(text)))}
            disabled={!voice.supported}
            className={cn(
              "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors",
              voice.listening
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:text-foreground disabled:opacity-40"
            )}
            aria-label={voice.listening ? "Parar de ouvir" : "Falar com a Luna"}
            title={voice.supported ? "Falar" : "Seu navegador não suporta reconhecimento de voz"}
          >
            <Mic className="h-4 w-4" />
            {voice.listening && <span className="absolute inset-0 animate-ping rounded-full border border-primary/60" />}
          </button>

          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); }
            }}
            rows={1}
            placeholder="O que você quer assistir?"
            className="max-h-28 min-h-10 flex-1 resize-none rounded-2xl border border-input bg-transparent px-3 py-2.5 text-[13px] outline-none focus:border-primary/60"
          />

          {busy ? (
            <button onClick={stop} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary" aria-label="Interromper">
              <Square className="h-3.5 w-3.5" fill="currentColor" />
            </button>
          ) : (
            <button
              onClick={() => send()}
              disabled={!input.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
              aria-label="Enviar"
            >
              <Send className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="mt-1.5 flex items-center justify-between px-1">
          <button
            onClick={() => { setVoiceMode((v) => !v); voice.cancel(); }}
            className={cn(
              "inline-flex items-center gap-1.5 text-[10.5px] transition-colors",
              voiceMode ? "text-primary" : "text-muted-foreground hover:text-foreground"
            )}
          >
            {voiceMode ? <PhoneOff className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
            {voiceMode ? "Modo voz ligado" : "Modo voz"}
          </button>
          <button
            onClick={() => voice.setMuted(!voice.muted)}
            className="inline-flex items-center gap-1.5 text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
          >
            {voice.muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
            {voice.muted ? "Som off" : "Som on"}
          </button>
        </div>
      </div>

      {showMemory && (
        <MemoryPanel memoryOn={memoryOn} onToggleMemory={toggleMemory} onClose={() => setShowMemory(false)} />
      )}
    </div>
  );
}