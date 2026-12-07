const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { Play, Info, Star, Calendar, Plus, Check, ChevronLeft, ChevronRight, Cast, Download } from "lucide-react";

import { useProfile } from "@/lib/ProfileContext";
import { cn } from "@/lib/utils";

export default function Hero({ items = [] }) {
  const { activeProfile } = useProfile();
  const [index, setIndex] = useState(0);
  const [fav, setFav] = useState(false);
  const valid = items.filter((i) => i && i.banner_url);
  const item = valid[index];

  const next = useCallback(() => setIndex((i) => (i + 1) % Math.max(valid.length, 1)), [valid.length]);
  const prev = useCallback(() => setIndex((i) => (i - 1 + valid.length) % Math.max(valid.length, 1)), [valid.length]);

  useEffect(() => {
    if (valid.length <= 1) return;
    const t = setInterval(next, 8000);
    return () => clearInterval(t);
  }, [next, valid.length]);

  useEffect(() => {
    if (!item || !activeProfile) { setFav(false); return; }
    (async () => {
      try {
        const f = await db.entities.Favorite.filter(
          { profile_id: activeProfile.id, content_id: String(item.id) },
          "-created_date",
          1
        );
        setFav(!!f.length);
      } catch { setFav(false); }
    })();
  }, [item, activeProfile]);

  const toggleFav = async () => {
    if (!activeProfile || !item) return;
    if (fav) {
      const ex = await db.entities.Favorite.filter(
        { profile_id: activeProfile.id, content_id: String(item.id) },
        "-created_date",
        1
      );
      if (ex[0]) await db.entities.Favorite.delete(ex[0].id);
      setFav(false);
    } else {
      await db.entities.Favorite.create({
        profile_id: activeProfile.id,
        content_type: item.type === "series" ? "series" : "movie",
        content_id: String(item.id),
        content_title: item.title,
        content_poster: item.poster_url,
      });
      setFav(true);
    }
  };

  if (!item) {
    return (
      <section className="border-b border-border">
        <div className="shell grid gap-8 py-10 lg:grid-cols-2 lg:items-center lg:py-16">
          <div className="space-y-4">
            <div className="h-3 w-24 rounded bg-secondary" />
            <div className="h-12 w-4/5 rounded bg-secondary" />
            <div className="h-3 w-40 rounded bg-secondary" />
            <div className="h-20 w-full max-w-md rounded bg-secondary" />
          </div>
          <div className="aspect-[16/10] rounded-xl bg-secondary" />
        </div>
      </section>
    );
  }

  const detailPath = item.type === "series" ? `/serie/${item.id}` : `/filme/${item.id}`;
  const watchPath = item.type === "series" ? `/assistir/series/${item.id}` : `/assistir/movie/${item.id}`;
  const genres = (item.genres || []).slice(0, 3);

  return (
    <section className="border-b border-border">
      <div className="shell">
        <div className="grid gap-8 py-8 sm:py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-center lg:gap-14 lg:py-16">
          <div className="order-2 lg:order-1">
            <div key={item.id} className="animate-fade-in-up">
              <div className="flex items-center gap-3">
                <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-primary">Em alta</span>
                <span className="h-px w-8 bg-border" />
                <span className="text-[11px] font-medium tabular-nums text-muted-foreground">
                  {String(index + 1).padStart(2, "0")} / {String(valid.length).padStart(2, "0")}
                </span>
              </div>

              <h1 className="mt-4 font-heading text-[2.15rem] font-semibold leading-[0.98] tracking-display text-balance sm:text-5xl lg:text-[3.9rem]">
                {item.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] text-muted-foreground">
                {item.rating_score ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Star className="w-3.5 h-3.5 text-primary" fill="currentColor" />
                    {Number(item.rating_score).toFixed(1)}
                  </span>
                ) : null}
                {item.year && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {item.year}
                  </span>
                )}
                {item.type === "series" && <span>Série</span>}
                {genres.length > 0 && <span className="truncate">{genres.join(" · ")}</span>}
              </div>

              {item.synopsis && (
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground line-clamp-3 sm:text-[15px]">
                  {item.synopsis}
                </p>
              )}

              <div className="mt-7 flex flex-wrap items-center gap-2.5">
                <Link
                  to={watchPath}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <Play className="w-4 h-4" fill="currentColor" /> Assistir
                </Link>
                <Link
                  to={detailPath}
                  className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
                >
                  <Info className="w-4 h-4" /> Detalhes
                </Link>
                {activeProfile && (
                  <button
                    onClick={toggleFav}
                    aria-label="Minha Lista"
                    className={cn(
                      "inline-flex h-11 w-11 items-center justify-center rounded-lg border transition-colors",
                      fav
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground"
                    )}
                  >
                    {fav ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  </button>
                )}
                <div className="flex items-center gap-2 lg:hidden">
                  <button aria-label="Transmitir na TV" className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-foreground">
                    <Cast className="w-4 h-4" />
                  </button>
                  <button aria-label="Baixar para offline" className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:text-foreground">
                    <Download className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <div className="relative aspect-[16/10] overflow-hidden rounded-xl border border-border bg-secondary">
              <img
                key={item.id}
                src={item.banner_url}
                alt={item.title}
                className="h-full w-full object-cover animate-fade-in"
              />
            </div>
          </div>
        </div>

        {valid.length > 1 && (
          <div className="flex items-center justify-between border-t border-border py-4">
            <div className="flex items-center gap-1.5">
              {valid.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setIndex(i)}
                  aria-label={`Destaque ${i + 1}`}
                  className={cn(
                    "h-1 rounded-full transition-all duration-300",
                    i === index ? "w-8 bg-primary" : "w-4 bg-border hover:bg-muted-foreground/50"
                  )}
                />
              ))}
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={prev}
                aria-label="Anterior"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={next}
                aria-label="Próximo"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}