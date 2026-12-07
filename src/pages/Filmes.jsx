const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState, useCallback } from "react";
import { tmdb } from "@/lib/tmdb";

import ContentCard from "@/components/streaming/ContentCard";
import CatalogToolbar from "@/components/streaming/CatalogToolbar";
import { toast } from "@/components/ui/use-toast";

export default function Filmes() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [sort, setSort] = useState("popular");
  const [genres, setGenres] = useState([]);
  const [activeGenre, setActiveGenre] = useState(null);
  const [filters, setFilters] = useState({ year: null, maxAge: null, minDuration: null, maxDuration: null });
  const [localMovies, setLocalMovies] = useState([]);

  useEffect(() => {
    tmdb.movieGenres().then(setGenres).catch(() => []);
  }, []);

  useEffect(() => {
    db.entities.Movie.filter({ published: true }, "-updated_date", 30)
      .then((list) => setLocalMovies(list.map((m) => ({ ...m, id: m.tmdb_id || `local_${m.id}`, type: "movie" }))))
      .catch(() => []);
  }, []);

  const buildParams = useCallback(() => {
    const sortBy = sort === "top" ? "vote_average.desc" : sort === "upcoming" ? "primary_release_date.desc" : "popularity.desc";
    const params = { sort_by: sortBy };
    if (sort === "top") params["vote_count.gte"] = 200;
    if (activeGenre) params.with_genres = activeGenre;
    if (filters.year) params.primary_release_year = filters.year;
    if (filters.minDuration) params["with_runtime.gte"] = filters.minDuration;
    if (filters.maxDuration) params["with_runtime.lte"] = filters.maxDuration;
    if (filters.maxAge) {
      params.certification_country = "BR";
      params["certification.lte"] = filters.maxAge;
    }
    return params;
  }, [sort, activeGenre, filters]);

  useEffect(() => {
    setPage(1);
    (async () => {
      setLoading(true);
      try {
        const list = await tmdb.discoverMovies(buildParams(), 1);
        setMovies(list);
        setHasMore(list.length >= 20);
      } catch (e) { setMovies([]); } finally { setLoading(false); }
    })();
  }, [buildParams]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = page + 1;
      const list = await tmdb.discoverMovies(buildParams(), next);
      setMovies((prev) => [...prev, ...list]);
      setPage(next);
      setHasMore(list.length >= 20);
    } catch (e) {} finally { setLoadingMore(false); }
  };

  const notify = (t) => toast(t);

  return (
    <div className="shell py-10">
      <header className="mb-8">
        <span className="eyebrow">Catálogo</span>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-display sm:text-4xl">Filmes</h1>
        <p className="mt-2 text-sm text-muted-foreground">{loading ? "Carregando…" : `${movies.length} títulos disponíveis`}</p>
      </header>

      <CatalogToolbar
        sortOptions={[
          { v: "popular", l: "Populares" },
          { v: "top", l: "Melhores" },
          { v: "upcoming", l: "Lançamentos" },
        ]}
        sort={sort}
        onSort={setSort}
        genres={genres}
        activeGenre={activeGenre}
        onGenre={setActiveGenre}
        filters={filters}
        onFilters={setFilters}
      />

      {localMovies.length > 0 && (
        <div className="mb-8">
          <h2 className="mb-4 font-heading text-lg font-semibold tracking-[-0.02em]">Catálogo Noturn</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {localMovies.map((m) => (
              <ContentCard key={m.id} item={m} type="movie" onToast={notify} />
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-secondary rounded-xl animate-pulse" />
          ))}
        </div>
      ) : movies.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">Nenhum filme encontrado.</div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {movies.map((m) => (
              <ContentCard key={m.id} item={m} type="movie" onToast={notify} />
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