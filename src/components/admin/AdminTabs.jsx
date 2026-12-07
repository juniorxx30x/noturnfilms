import React, { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function AdminTabs({ tabs, active, onChange }) {
  const scrollerRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const drag = useRef({ down: false, startX: 0, startScroll: 0, moved: false });

  const updateEdges = () => {
    const el = scrollerRef.current;
    if (!el) return;
    setEdges({
      left: el.scrollLeft > 4,
      right: el.scrollLeft + el.clientWidth < el.scrollWidth - 4,
    });
  };

  useEffect(() => {
    updateEdges();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      el.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [tabs.length]);

  const step = (dir) => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(240, el.clientWidth * 0.6), behavior: "smooth" });
  };

  const onDown = (e) => {
    if (e.pointerType === "touch") return;
    const el = scrollerRef.current;
    if (!el) return;
    drag.current = { down: true, startX: e.clientX, startScroll: el.scrollLeft, moved: false };
  };
  const onMove = (e) => {
    if (!drag.current.down) return;
    const el = scrollerRef.current;
    const dx = e.clientX - drag.current.startX;
    if (Math.abs(dx) > 4) drag.current.moved = true;
    el.scrollLeft = drag.current.startScroll - dx;
  };
  const onUp = () => { drag.current.down = false; };

  const arrow = "absolute top-1/2 z-10 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-card transition-colors hover:bg-secondary";

  return (
    <div className="relative mb-6">
      {edges.left && (
        <button type="button" onClick={() => step(-1)} className={cn(arrow, "-left-1")} aria-label="Rolar opções para a esquerda">
          <ChevronLeft className="h-4 w-4" />
        </button>
      )}

      <div
        ref={scrollerRef}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        className={cn("no-scrollbar flex snap-x gap-2 overflow-x-auto scroll-smooth py-1", edges.left && "pl-9", edges.right && "pr-9")}
      >
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => { if (!drag.current.moved) onChange(t.id); }}
            className={cn(
              "inline-flex shrink-0 snap-start items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-colors",
              active === t.id
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border text-muted-foreground hover:bg-secondary hover:text-foreground"
            )}
          >
            <t.icon className="h-4 w-4" /> {t.label}
          </button>
        ))}
      </div>

      {edges.right && (
        <button type="button" onClick={() => step(1)} className={cn(arrow, "-right-1")} aria-label="Rolar opções para a direita">
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}