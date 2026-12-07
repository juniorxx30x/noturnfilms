import React, { useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";
import { cn } from "@/lib/utils";

const PILL =
  "whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors";
const PILL_IDLE = "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground";
const PILL_ACTIVE = "border-primary bg-primary text-primary-foreground";
const FIELD =
  "h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground outline-none transition-colors hover:border-foreground/20 focus:border-primary/70 focus:ring-2 focus:ring-primary/20";

export default function CatalogToolbar({
  sortOptions = [],
  sort,
  onSort,
  genres = [],
  activeGenre,
  onGenre,
  filters,
  onFilters,
  showDuration = true,
  showAge = true,
}) {
  const [filterOpen, setFilterOpen] = useState(false);
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 30 }, (_, i) => currentYear - i);
  const hasActiveFilters = filters.year || filters.maxAge || filters.minDuration || filters.maxDuration;

  return (
    <div className="mb-6">
      <div className="mb-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
        {sortOptions.map((opt) => (
          <button
            key={opt.v}
            onClick={() => onSort(opt.v)}
            className={cn(PILL, sort === opt.v ? PILL_ACTIVE : PILL_IDLE)}
          >
            {opt.l}
          </button>
        ))}
        <button
          onClick={() => setFilterOpen(!filterOpen)}
          className={cn(PILL, "inline-flex shrink-0 items-center gap-2", filterOpen || hasActiveFilters ? PILL_ACTIVE : PILL_IDLE)}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" /> Filtros
          {hasActiveFilters && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
        </button>
      </div>

      {genres.length > 0 && (
        <div className="mb-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
          <button
            onClick={() => onGenre(null)}
            className={cn(PILL, !activeGenre ? PILL_ACTIVE : PILL_IDLE)}
          >
            Todos
          </button>
          {genres.map((g) => (
            <button
              key={g.id}
              onClick={() => onGenre(g.id)}
              className={cn(PILL, activeGenre === g.id ? PILL_ACTIVE : PILL_IDLE)}
            >
              {g.name}
            </button>
          ))}
        </div>
      )}

      {filterOpen && (
        <div className="animate-fade-in rounded-xl border border-border bg-card p-5">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Ano</label>
              <select
                value={filters.year || ""}
                onChange={(e) => onFilters({ ...filters, year: e.target.value || null })}
                className={FIELD}
              >
                <option value="">Todos os anos</option>
                {years.map((y) => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>
            {showAge && (
              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Classificação máxima</label>
                <select
                  value={filters.maxAge || ""}
                  onChange={(e) => onFilters({ ...filters, maxAge: e.target.value || null })}
                  className={FIELD}
                >
                  <option value="">Todas</option>
                  <option value="L">L (Livre)</option>
                  <option value="10">10 anos</option>
                  <option value="12">12 anos</option>
                  <option value="14">14 anos</option>
                  <option value="16">16 anos</option>
                  <option value="18">18 anos</option>
                </select>
              </div>
            )}
            {showDuration && (
              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Duração mín (min)</label>
                <input
                  type="number"
                  min="0"
                  value={filters.minDuration || ""}
                  onChange={(e) => onFilters({ ...filters, minDuration: e.target.value ? Number(e.target.value) : null })}
                  placeholder="0"
                  className={FIELD}
                />
              </div>
            )}
            {showDuration && (
              <div>
                <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">Duração máx (min)</label>
                <input
                  type="number"
                  min="0"
                  value={filters.maxDuration || ""}
                  onChange={(e) => onFilters({ ...filters, maxDuration: e.target.value ? Number(e.target.value) : null })}
                  placeholder="240"
                  className={FIELD}
                />
              </div>
            )}
          </div>
          {hasActiveFilters && (
            <button
              onClick={() => onFilters({ year: null, maxAge: null, minDuration: null, maxDuration: null })}
              className="mt-4 inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              <X className="w-3 h-3" /> Limpar filtros
            </button>
          )}
        </div>
      )}
    </div>
  );
}