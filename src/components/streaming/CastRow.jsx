import React from "react";

export default function CastRow({ cast }) {
  if (!cast || cast.length === 0) return null;
  return (
    <section className="mt-10 max-w-[1400px]">
      <h3 className="mb-4 font-heading text-lg font-semibold tracking-[-0.02em]">Elenco</h3>
      <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
        {cast.map((c, i) => (
          <div key={i} className="w-[96px] shrink-0 text-center sm:w-[112px]">
            <div className="mx-auto mb-2 h-[96px] w-[96px] overflow-hidden rounded-full border border-border bg-secondary sm:h-[112px] sm:w-[112px]">
              {c.profile_url ? (
                <img src={c.profile_url} alt={c.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-heading text-2xl text-muted-foreground">
                  {c.name?.charAt(0)}
                </div>
              )}
            </div>
            <p className="truncate text-[13px] font-medium">{c.name}</p>
            {c.character && <p className="truncate text-[11px] text-muted-foreground">{c.character}</p>}
          </div>
        ))}
      </div>
    </section>
  );
}