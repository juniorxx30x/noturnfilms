import React, { useEffect, useState } from "react";
import { tmdb } from "@/lib/tmdb";
import ContentCard from "@/components/streaming/ContentCard";
import { toast } from "@/components/ui/use-toast";

export default function EmBreve() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [p1, p2, p3] = await Promise.all([
          tmdb.upcomingMovies(1),
          tmdb.upcomingMovies(2),
          tmdb.upcomingMovies(3),
        ]);
        setMovies([...p1, ...p2, ...p3]);
        setHasMore(true);
      } catch (e) {} finally { setLoading(false); }
    })();
  }, []);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = page + 3;
      const [a, b, c] = await Promise.all([
        tmdb.upcomingMovies(next),
        tmdb.upcomingMovies(next + 1),
        tmdb.upcomingMovies(next + 2),
      ]);
      setMovies((prev) => [...prev, ...a, ...b, ...c]);
      setPage(next);
      if (a.length + b.length + c.length < 60) setHasMore(false);
    } catch (e) {} finally { setLoadingMore(false); }
  };

  const notify = (t) => toast(t);

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-8">
      <header className="mb-8">
        <h1 className="section-line text-3xl sm:text-4xl font-bold font-heading">Em Breve</h1>
        <p className="text-muted-foreground mt-2 ml-4">{loading ? "…" : `${movies.length} títulos em breve`}</p>
      </header>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-secondary rounded-xl animate-pulse" />
          ))}
        </div>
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
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-white font-semibold hover:scale-105 transition-transform disabled:opacity-50"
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