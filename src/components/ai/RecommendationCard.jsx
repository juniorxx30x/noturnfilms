import React from "react";
import { Link } from "react-router-dom";
import { Play, Star } from "lucide-react";

export default function RecommendationCard({ item }) {
  if (!item) return null;
  return (
    <div className="group flex gap-3 rounded-xl border border-border bg-surface p-2.5 transition-colors hover:border-foreground/20">
      <div className="h-[104px] w-[70px] shrink-0 overflow-hidden rounded-lg bg-secondary">
        {item.poster ? (
          <img src={item.poster} alt={item.title} loading="lazy" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-[10px] text-muted-foreground">sem capa</div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <p className="truncate text-[13px] font-semibold leading-tight">{item.title}</p>
          {item.rating ? (
            <span className="flex shrink-0 items-center gap-0.5 text-[11px] font-medium text-foreground">
              <Star className="h-3 w-3 text-primary" fill="currentColor" />
              {item.rating}
            </span>
          ) : null}
        </div>
        <p className="mt-0.5 text-[11px] text-muted-foreground">
          {[item.year, (item.genres || []).join(" · ")].filter(Boolean).join(" • ")}
        </p>
        {item.reason && <p className="mt-1 line-clamp-2 text-[11.5px] leading-snug text-muted-foreground">{item.reason}</p>}
        <Link
          to={`/assistir/${item.type}/${item.id}`}
          className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-primary px-2.5 py-1 text-[11px] font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          <Play className="h-3 w-3" fill="currentColor" /> Assistir
        </Link>
      </div>
    </div>
  );
}