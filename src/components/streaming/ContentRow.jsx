import React, { useRef } from "react";
import { ChevronLeft, ChevronRight, ArrowRight } from "lucide-react";
import ContentCard from "./ContentCard";
import { Link } from "react-router-dom";

const ARROW =
  "inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground";

export default function ContentRow({ title, items = [], type = "movie", onToast, viewAllTo, emptyText }) {
  const scrollerRef = useRef(null);

  const scroll = (dir) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * (el.clientWidth * 0.8), behavior: "smooth" });
  };

  if (!items || items.length === 0) {
    if (!emptyText) return null;
    return (
      <section className="mb-10 px-4 sm:px-6 lg:px-10">
        <h2 className="font-heading text-lg font-semibold sm:text-xl">{title}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{emptyText}</p>
      </section>
    );
  }

  return (
    <section className="group/row mb-10 sm:mb-12">
      <div className="mb-4 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <h2 className="font-heading text-lg font-semibold tracking-[-0.02em] sm:text-xl">{title}</h2>
        <div className="flex items-center gap-1.5">
          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="mr-1 hidden items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
            >
              Ver tudo <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
          <button onClick={() => scroll(-1)} className={ARROW} aria-label="Anterior">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button onClick={() => scroll(1)} className={ARROW} aria-label="Próximo">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        className="flex gap-3 overflow-x-auto no-scrollbar scroll-smooth px-4 pb-2 sm:gap-4 sm:px-6 lg:px-10"
      >
        {items.map((item) => (
          <div key={item.id} className="w-[146px] shrink-0 sm:w-[166px] md:w-[186px]">
            <ContentCard item={item} type={item.type === "series" ? "series" : type} onToast={onToast} />
          </div>
        ))}
      </div>
    </section>
  );
}