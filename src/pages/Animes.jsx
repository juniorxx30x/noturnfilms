import React, { useEffect, useState, useCallback } from "react";
import { tmdb } from "@/lib/tmdb";
import ContentCard from "@/components/streaming/ContentCard";
import CatalogToolbar from "@/components/streaming/CatalogToolbar";
import { toast } from "@/components/ui/use-toast";

const ANIME_GENRE = 16;

export default function Animes() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [tab, setTab] = useState("series");
  const [genres, setGenres] = useState([]);
  const [activeGenre, setActiveGenre] = useState(null);
  const [filters, setFilters] = useState({ year: null, maxAge: null, minDuration: null, maxDuration: null });

  useEffect(() => {
    tmdb.tvGenres().then(setGenres).catch(() => []);
  }, []);

  const buildParams = useCallback(() => {
    const params = { with_original_language: "ja", sort_by: "popularity.desc" };
    const genreList = [ANIME_GENRE];
    if (activeGenre) genreList.push(activeGenre);
    params.with_genres = genreList.join(",");
    if (filters.year) {
      if (tab === "movies") params.primary_release_year = filters.year;
      else params.first_air_date_year = filters.year;
    }
    if (tab === "movies") {
      if (filters.minDuration) params["with_runtime.gte"] = filters.minDuration;
      if (filters.maxDuration) params["with_runtime.lte"] = filters.maxDuration;
      if (filters.maxAge) {
        params.certification_country = "BR";
        params["certification.lte"] = filters.maxAge;
      }
    }
    return params;
  }, [activeGenre, filters, tab]);

  useEffect(() => {
    setPage(1);
    (async () => {
      setLoading(true);
      try {
        const fn = tab === "movies" ? tmdb.discoverMovies : tmdb.discoverSeries;
        const list = await fn(buildParams(), 1);
        setItems(list);
        setHasMore(list.length >= 20);
      } catch (e) { setItems([]); } finally { setLoading(false); }
    })();
  }, [buildParams, tab]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = page + 1;
      const fn = tab === "movies" ? tmdb.discoverMovies : tmdb.discoverSeries;
      const list = await fn(buildParams(), next);
      setItems((prev) => [...prev, ...list]);
      setPage(next);
      setHasMore(list.length >= 20);
    } catch (e) {} finally { setLoadingMore(false); }
  };

  const notify = (t) => toast(t);

  return (
    <div className="shell py-10">
      <header className="mb-8">
        <span className="eyebrow">Catálogo</span>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-display sm:text-4xl">Animes</h1>
        <p className="mt-2 text-sm text-muted-foreground">{loading ? "Carregando…" : `${items.length} títulos disponíveis`}</p>
      </header>

      <div className="mb-4 flex items-center gap-2">
        {[
          { v: "series", l: "Séries" },
          { v: "movies", l: "Filmes" },
        ].map((opt) => (
          <button
            key={opt.v}
            onClick={() => setTab(opt.v)}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              tab === opt.v ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground"
            }`}
          >
            {opt.l}
          </button>
        ))}
      </div>

      <CatalogToolbar
        sortOptions={[]}
        sort=""
        onSort={() => {}}
        genres={genres}
        activeGenre={activeGenre}
        onGenre={setActiveGenre}
        filters={filters}
        onFilters={setFilters}
        showDuration={tab === "movies"}
        showAge={tab === "movies"}
      />

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-secondary rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">Nenhum anime encontrado.</div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {items.map((item) => (
              <ContentCard key={item.id} item={item} type={item.type} onToast={notify} />
            ))}
          </div>
          {hasMore && (
            <div className="text-center mt-8">
              <button
                onClick={loadMore}
                disabled={loadingMore}
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium text-foreground transition-colors hover:bg-secondary disabled:opacity-50"
              >
                {loadingMore ? "Carregando…" : "Carregar mais"}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}