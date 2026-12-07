const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Play, Plus, Check, Star } from "lucide-react";

import { useProfile } from "@/lib/ProfileContext";
import { cn } from "@/lib/utils";

export default function ContentCard({ item, type = "movie", onToast }) {
  const { activeProfile } = useProfile();
  const [fav, setFav] = useState(item._fav || false);
  const [busy, setBusy] = useState(false);
  const realType = item.type === "series" ? "series" : type;
  const detailPath = realType === "series" ? `/serie/${item.id}` : `/filme/${item.id}`;

  const toggleFav = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!activeProfile) {
      onToast?.({ title: "Selecione um perfil", description: "Escolha um perfil para usar a Minha Lista." });
      return;
    }
    setBusy(true);
    try {
      if (fav) {
        const existing = await db.entities.Favorite.filter(
          { profile_id: activeProfile.id, content_id: String(item.id) },
          "-created_date",
          5
        );
        if (existing[0]) await db.entities.Favorite.delete(existing[0].id);
        setFav(false);
      } else {
        await db.entities.Favorite.create({
          profile_id: activeProfile.id,
          content_type: realType === "series" ? "series" : "movie",
          content_id: String(item.id),
          content_title: item.title,
          content_poster: item.poster_url,
        });
        setFav(true);
      }
    } catch (err) {
      onToast?.({ title: "Erro", description: "Não foi possível atualizar a lista." });
    } finally {
      setBusy(false);
    }
  };

  const meta = [
    item.year || null,
    item.type === "series" && item.seasons_count ? `${item.seasons_count} temp.` : null,
  ].filter(Boolean).join(" · ");

  return (
    <Link to={detailPath} className="group relative block w-full">
      <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-border bg-secondary transition-colors duration-300 group-hover:border-foreground/25">
        {item.poster_url ? (
          <img
            src={item.poster_url}
            alt={item.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center px-2 text-center text-xs text-muted-foreground">
            {item.title}
          </div>
        )}

        <div className="absolute inset-0 bg-background/0 transition-colors duration-300 group-hover:bg-background/45" />

        <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-foreground/30 bg-background/70">
            <Play className="ml-0.5 w-4 h-4" fill="currentColor" />
          </span>
        </div>

        {item.rating_score ? (
          <div className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-md bg-background/85 px-1.5 py-0.5 text-[10px] font-medium tabular-nums">
            <Star className="w-2.5 h-2.5 text-primary" fill="currentColor" />
            {Number(item.rating_score).toFixed(1)}
          </div>
        ) : null}

        <button
          onClick={toggleFav}
          disabled={busy}
          aria-label={fav ? "Remover da Minha Lista" : "Adicionar à Minha Lista"}
          className={cn(
            "absolute bottom-2 right-2 flex h-8 w-8 items-center justify-center rounded-md border transition-colors duration-200 disabled:opacity-60 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-visible:opacity-100",
            fav
              ? "border-primary bg-primary text-primary-foreground"
              : "border-border/60 bg-background/85 text-foreground hover:border-foreground/40"
          )}
        >
          {fav ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
        </button>
      </div>

      <div className="mt-2.5">
        <p className="truncate text-[13px] font-medium leading-snug transition-colors group-hover:text-primary">
          {item.title}
        </p>
        {meta && <p className="mt-0.5 text-[11px] text-muted-foreground">{meta}</p>}
      </div>
    </Link>
  );
}