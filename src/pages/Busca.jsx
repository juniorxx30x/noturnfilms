import React, { useEffect, useState } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Search, ArrowLeft } from "lucide-react";
import { tmdb } from "@/lib/tmdb";
import ContentCard from "@/components/streaming/ContentCard";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/use-toast";

export default function Busca() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const [input, setInput] = useState(q);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);

  useEffect(() => {
    setInput(q);
    if (!q) { setResults([]); return; }
    (async () => {
      setLoading(true);
      setPage(1);
      try {
        const res = await tmdb.search(q, 1);
        setResults(res);
        setHasMore(res.length >= 20);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [q]);

  const submitSearch = (e) => {
    e.preventDefault();
    if (input.trim()) {
      setParams({ q: input.trim() });
    }
  };

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const next = page + 1;
      const res = await tmdb.search(q, next);
      setResults((prev) => [...prev, ...res]);
      setPage(next);
      setHasMore(res.length >= 20);
    } catch (e) {} finally { setLoadingMore(false); }
  };

  const notify = (t) => toast(t);

  return (
    <div className="shell py-10">
      <header className="mb-8">
        <Link to="/" className="mb-3 inline-flex items-center gap-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Link>
        <h1 className="mb-4 font-heading text-2xl font-semibold tracking-display sm:text-3xl">Busca</h1>
        <form onSubmit={submitSearch} className="relative max-w-2xl">
          <Search className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Buscar filmes, séries..."
            className="pl-12 h-12 text-base"
            autoFocus
          />
        </form>
      </header>

      {!q ? (
        <div className="text-center py-20">
          <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Digite para buscar filmes e séries.</p>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="aspect-[2/3] bg-secondary rounded-xl animate-pulse" />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="text-center py-20">
          <Search className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">Nenhum resultado para "{q}".</p>
        </div>
      ) : (
        <>
          <p className="text-muted-foreground text-sm mb-4">{results.length} resultados para "{q}"</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
            {results.map((item) => (
              <ContentCard key={`${item.type}-${item.id}`} item={item} type={item.type} onToast={notify} />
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