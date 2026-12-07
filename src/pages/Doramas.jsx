import React, { useEffect, useState, useCallback } from "react";
import { tmdb } from "@/lib/tmdb";
import ContentCard from "@/components/streaming/ContentCard";
import CatalogToolbar from "@/components/streaming/CatalogToolbar";
import { toast } from "@/components/ui/use-toast";

export default function Doramas() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [sort, setSort] = useState("popular");
  const [genres, setGenres] = useState([]);
  const [activeGenre, setActiveGenre] = useState(null);
  const [filters, setFilters] = useState({ year: null, maxAge: null, minDuration: null, maxDuration: null });

  useEffect(() => {
    tmdb.tvGenres().then(setGenres).catch(() => []);
  }, []);

  const buildParams = useCallback(() => {
    const sortBy = sort === "top" ? "vote_average.desc" : "popularity.desc";
    const params = { with_original_language: "ko", sort_by: sortBy };
    if (sort === "top") params["vote_count.gte"] = 100;
    if (activeGenre) params.with_genres = activeGenre;
    if (filters.year) params.first_air_date_year = filters.year;
    return params;
  }, [sort, activeGenre, filters]);

  useEffect(() => {
    setPage(1);
    (async () => {
      setLoading(true);
      try {
        const list = await tmdb.discoverSeries(buildParams(), 1);
        setItems(list);
        setHasMore(list.length >= 20);
      } catch (e) { setItems([]); } finally { setLoading(false); }
    })();
  }, [buildParams]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = page + 1;
      const list = await tmdb.discoverSeries(buildParams(), next);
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
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-display sm:text-4xl">Doramas</h1>
        <p className="mt-2 text-sm text-muted-foreground">{loading ? "Carregando…" : `${items.length} títulos disponíveis`}</p>
      </header>

      <CatalogToolbar
        sortOptions={[
          { v: "popular", l: "Populares" },
          { v: "top", l: "Melhores" },
        ]}
        sort={sort}
        onSort={setSort}
        genres={genres}
        activeGenre={activeGenre}
        onGenre={setActiveGenre}
        filters={filters}
        onFilters={setFilters}
        showDuration={false}
        showAge={false}
      />

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-secondary rounded-xl animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">Nenhum dorama encontrado.</div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {items.map((item) => (
              <ContentCard key={item.id} item={item} type="series" onToast={notify} />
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