import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, X } from "lucide-react";

export default function SearchOverlay({ open, onClose }) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    onClose();
    navigate(`/busca?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="fixed inset-0 z-[70] bg-background animate-fade-in">
      <div className="mx-auto max-w-2xl px-5 pt-20 pb-12">
        <form onSubmit={submit} className="flex items-center gap-3 border-b border-border pb-4">
          <Search className="h-5 w-5 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar filmes, séries, animes..."
            className="flex-1 bg-transparent font-heading text-xl font-medium outline-none placeholder:text-muted-foreground/60 sm:text-2xl"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar busca"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <X className="w-5 h-5" />
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between gap-4">
          <p className="text-sm text-muted-foreground">
            Pressione Enter para ver a lista completa de resultados.
          </p>
          {query.trim() && (
            <button
              type="submit"
              className="inline-flex h-9 shrink-0 items-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Buscar
            </button>
          )}
        </div>
      </div>
    </div>
  );
}