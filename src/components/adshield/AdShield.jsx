import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Shield, ShieldOff, ChevronDown, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";

const KEY = "noturn_adshield_v1";

const DEFAULTS = {
  enabled: true,
  filters: { popups: true, newTabs: true, redirects: true, overlays: true },
  allowlist: [],
};

const FILTER_INFO = [
  { id: "popups", label: "Bloquear pop-ups", hint: "Impede janelas abertas pelo player ou por scripts da página." },
  { id: "newTabs", label: "Bloquear novas abas", hint: "Barra target=\"_blank\" disparado por anúncios." },
  { id: "redirects", label: "Bloquear redirecionamentos", hint: "Impede que o player navegue a página para fora do site." },
  { id: "overlays", label: "Remover camadas sobrepostas", hint: "Limpa elementos de anúncio injetados por cima do conteúdo." },
];

// Flags de sandbox aplicadas ao iframe do player: sem pop-ups, sem navegação do topo,
// sem downloads. Mantém scripts, mídia e tela cheia para o vídeo continuar funcionando.
const SANDBOX_PROTECTED = "allow-scripts allow-same-origin allow-forms allow-presentation";

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "null");
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...raw, filters: { ...DEFAULTS.filters, ...(raw.filters || {}) } };
  } catch {
    return DEFAULTS;
  }
}

const Ctx = createContext(null);

export function AdShieldProvider({ children }) {
  const [prefs, setPrefs] = useState(load);
  const [blocked, setBlocked] = useState(0);
  const counter = useRef(0);

  const bump = () => {
    counter.current += 1;
    setBlocked(counter.current);
  };

  const save = (next) => {
    setPrefs(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* modo privado */ }
  };

  const toggle = () => save({ ...prefs, enabled: !prefs.enabled });
  const setFilter = (id, value) => save({ ...prefs, filters: { ...prefs.filters, [id]: value } });
  const addDomain = (domain) => {
    const d = String(domain || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!d || prefs.allowlist.includes(d)) return;
    save({ ...prefs, allowlist: [...prefs.allowlist, d] });
  };
  const removeDomain = (domain) => save({ ...prefs, allowlist: prefs.allowlist.filter((d) => d !== domain) });

  const isAllowed = (host) => {
    if (!host) return false;
    const h = String(host).toLowerCase();
    return prefs.allowlist.some((d) => h === d || h.endsWith(`.${d}`));
  };

  const getSandbox = (url) => {
    if (!prefs.enabled) return undefined;
    let host = "";
    try { host = new URL(url).hostname; } catch { return SANDBOX_PROTECTED; }
    return isAllowed(host) ? undefined : SANDBOX_PROTECTED;
  };

  useEffect(() => {
    if (!prefs.enabled || !prefs.filters.popups) return;
    const nativeOpen = window.open;
    window.open = function (url, ...rest) {
      let host = "";
      try { host = new URL(String(url), window.location.href).hostname; } catch { /* relativo */ }
      if (!host || host === window.location.hostname || isAllowed(host)) {
        return nativeOpen.call(window, url, ...rest);
      }
      bump();
      return null;
    };
    return () => { window.open = nativeOpen; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.enabled, prefs.filters.popups, prefs.allowlist]);

  useEffect(() => {
    if (!prefs.enabled || !prefs.filters.overlays) return;
    const AD_PATTERN = /(^|[-_])(ad|ads|adv|advert|adsbygoogle|popunder|sponsor)([-_]|$)/i;
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        for (const node of m.addedNodes) {
          if (!(node instanceof HTMLElement) || node.closest("#root")) continue;
          const tag = node.tagName.toLowerCase();
          const marker = `${node.id} ${typeof node.className === "string" ? node.className : ""}`;
          if (tag === "ins" || AD_PATTERN.test(marker)) {
            node.remove();
            bump();
          }
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.enabled, prefs.filters.overlays]);

  const value = useMemo(
    () => ({ prefs, blocked, toggle, setFilter, addDomain, removeDomain, getSandbox, isAllowed }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [prefs, blocked]
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAdShield() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAdShield precisa do AdShieldProvider");
  return ctx;
}

export function AdShieldButton({ className }) {
  const { prefs, blocked, toggle, setFilter, addDomain, removeDomain } = useAdShield();
  const [open, setOpen] = useState(false);
  const [domain, setDomain] = useState("");

  return (
    <div className={cn("relative", className)}>
      <button
        type="button"
        onClick={toggle}
        onContextMenu={(e) => { e.preventDefault(); setOpen((o) => !o); }}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[12px] font-medium transition-colors",
          prefs.enabled
            ? "border-primary/40 bg-primary/10 text-foreground hover:bg-primary/15"
            : "border-border bg-secondary text-muted-foreground hover:text-foreground"
        )}
        aria-pressed={prefs.enabled}
        title={prefs.enabled ? "Proteção ativa — clique para desativar" : "Proteção desativada — clique para ativar"}
      >
        {prefs.enabled ? <Shield className="h-4 w-4 text-primary" /> : <ShieldOff className="h-4 w-4" />}
        {prefs.enabled ? "Proteção ativa" : "Proteção desativada"}
        {prefs.enabled && blocked > 0 && (
          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-semibold text-primary-foreground">{blocked}</span>
        )}
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.stopPropagation(); setOpen((o) => !o); } }}
          className="ml-1 border-l border-border/60 pl-1.5 text-muted-foreground"
          aria-label="Configurações da proteção"
        >
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        </span>
      </button>

      {open && (
        <div className="absolute right-0 top-11 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-border bg-popover p-4 shadow-pop animate-fade-in">
          <div className="mb-3 flex items-start justify-between gap-3">
            <div>
              <p className="text-sm font-semibold">Escudo de anúncios</p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
                {prefs.enabled ? "Bloqueios ativos neste dispositivo." : "Nada está sendo bloqueado."}
                {blocked > 0 && prefs.enabled ? ` ${blocked} bloqueio(s) nesta sessão.` : ""}
              </p>
            </div>
            <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground" aria-label="Fechar">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-1.5">
            {FILTER_INFO.map((f) => (
              <label key={f.id} className="flex cursor-pointer items-start gap-2.5 rounded-lg px-1 py-1.5 hover:bg-secondary/60">
                <input
                  type="checkbox"
                  checked={!!prefs.filters[f.id]}
                  onChange={(e) => setFilter(f.id, e.target.checked)}
                  disabled={!prefs.enabled}
                  className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]"
                />
                <span className="min-w-0">
                  <span className="block text-[12.5px] font-medium">{f.label}</span>
                  <span className="block text-[11px] leading-snug text-muted-foreground">{f.hint}</span>
                </span>
              </label>
            ))}
          </div>

          <div className="mt-3 border-t border-border pt-3">
            <p className="mb-1.5 text-[11px] font-medium uppercase tracking-label text-muted-foreground">Domínios confiáveis</p>
            <div className="flex gap-1.5">
              <input
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="exemplo.com"
                className="h-8 min-w-0 flex-1 rounded-md border border-input bg-transparent px-2 text-xs"
              />
              <button
                onClick={() => { addDomain(domain); setDomain(""); }}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-secondary px-2 text-xs hover:bg-surface-hover"
              >
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
            <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">
              Domínios aqui reproduzem sem nenhum bloqueio — use se um player parar de funcionar.
            </p>
            {prefs.allowlist.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {prefs.allowlist.map((d) => (
                  <span key={d} className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-[11px]">
                    {d}
                    <button onClick={() => removeDomain(d)} aria-label={`Remover ${d}`} className="text-muted-foreground hover:text-destructive">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}