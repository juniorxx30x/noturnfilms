const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Plus, Check, Star, Clock, Calendar, Clapperboard, Film, ArrowLeft } from "lucide-react";

import { useProfile } from "@/lib/ProfileContext";
import ContentRow from "@/components/streaming/ContentRow";
import CastRow from "@/components/streaming/CastRow";
import { tmdb } from "@/lib/tmdb";
import { isSafeContentId } from "@/lib/security";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

export default function MovieDetail() {
  const id = window.location.pathname.split("/").pop();
  const { activeProfile } = useProfile();
  const [movie, setMovie] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [fav, setFav] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showTrailer, setShowTrailer] = useState(false);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        // Route params are untrusted input: reject anything that is not a
        // content id before it reaches the database or the TMDB API.
        if (!isSafeContentId(id)) { setMovie(null); return; }
        let m;
        if (id.startsWith("local_")) {
          const entityId = id.replace("local_", "");
          m = await db.entities.Movie.get(entityId);
          m = { ...m, id };
        } else {
          m = await tmdb.movieDetail(id);
          try {
            const sim = await tmdb.similarMovies(id);
            setSimilar(sim);
          } catch {}
        }
        setMovie(m);
        if (activeProfile) {
          const f = await db.entities.Favorite.filter({ profile_id: activeProfile.id, content_id: String(id) }, "-created_date", 1);
          setFav(!!f.length);
        }
      } catch (e) {} finally { setLoading(false); }
    })();
  }, [id, activeProfile]);

  const toggleFav = async () => {
    if (!activeProfile) return toast({ title: "Selecione um perfil" });
    if (fav) {
      const ex = await db.entities.Favorite.filter({ profile_id: activeProfile.id, content_id: String(id) }, "-created_date", 1);
      if (ex[0]) await db.entities.Favorite.delete(ex[0].id);
      setFav(false);
    } else {
      await db.entities.Favorite.create({ profile_id: activeProfile.id, content_type: "movie", content_id: String(id), content_title: movie.title, content_poster: movie.poster_url });
      setFav(true);
    }
  };

  if (loading) {
    return (
      <div className="shell py-10">
        <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
          <div className="aspect-[2/3] animate-pulse rounded-xl bg-secondary" />
          <div className="space-y-4">
            <div className="h-3 w-20 animate-pulse rounded bg-secondary" />
            <div className="h-12 w-2/3 animate-pulse rounded bg-secondary" />
            <div className="h-3 w-40 animate-pulse rounded bg-secondary" />
            <div className="h-24 w-full max-w-xl animate-pulse rounded bg-secondary" />
          </div>
        </div>
      </div>
    );
  }

  if (!movie) return <div className="py-32 text-center text-sm text-muted-foreground">Filme não encontrado.</div>;

  const meta = [
    movie.rating_score ? { icon: Star, text: Number(movie.rating_score).toFixed(1), strong: true } : null,
    movie.year ? { icon: Calendar, text: movie.year } : null,
    movie.duration_minutes ? { icon: Clock, text: `${movie.duration_minutes} min` } : null,
  ].filter(Boolean);

  return (
    <div className="pb-16">
      <div className="relative overflow-hidden border-b border-border">
        {movie.banner_url && (
          <div className="absolute inset-0">
            <img src={movie.banner_url} alt="" className="h-full w-full object-cover opacity-35" />
            <div className="absolute inset-0 bg-background/75" />
          </div>
        )}

        <div className="shell relative py-8 sm:py-12">
          <Link
            to="/filmes"
            className="inline-flex items-center gap-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar
          </Link>

          <div className="mt-6 grid gap-6 sm:gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
            <div className="mx-auto w-40 sm:w-52 lg:mx-0 lg:w-full">
              <div className="aspect-[2/3] overflow-hidden rounded-xl border border-border bg-secondary">
                {movie.poster_url && <img src={movie.poster_url} alt={movie.title} className="h-full w-full object-cover" />}
              </div>
            </div>

            <div>
              <span className="eyebrow inline-flex items-center gap-1.5">
                <Film className="w-3.5 h-3.5" /> Filme
              </span>

              <h1 className="mt-3 font-heading text-3xl font-semibold leading-[1.02] tracking-display text-balance sm:text-4xl lg:text-5xl">
                {movie.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
                {meta.map((m, i) => (
                  <span key={i} className={cn("inline-flex items-center gap-1.5", m.strong && "font-medium text-foreground")}>
                    <m.icon className={cn("w-3.5 h-3.5", m.strong && "text-primary")} fill={m.strong ? "currentColor" : "none"} />
                    {m.text}
                  </span>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                <Link
                  to={`/assistir/movie/${movie.id}`}
                  className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  <Play className="w-4 h-4" fill="currentColor" /> Assistir
                </Link>
                <button
                  onClick={toggleFav}
                  className={cn(
                    "inline-flex h-11 items-center gap-2 rounded-lg border px-5 text-sm font-medium transition-colors",
                    fav
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-foreground hover:bg-secondary"
                  )}
                >
                  {fav ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  {fav ? "Na lista" : "Minha lista"}
                </button>
                {movie.trailer_url && (
                  <button
                    onClick={() => setShowTrailer(true)}
                    className="inline-flex h-11 items-center gap-2 rounded-lg border border-border px-5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <Film className="w-4 h-4" /> Trailer
                  </button>
                )}
              </div>

              {movie.synopsis && (
                <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {movie.synopsis}
                </p>
              )}

              <div className="mt-8 grid max-w-2xl gap-6 border-t border-border pt-6 text-sm sm:grid-cols-2">
                {movie.genres?.length > 0 && (
                  <div>
                    <p className="eyebrow mb-2">Gêneros</p>
                    <p className="text-foreground/90">{movie.genres.join(", ")}</p>
                  </div>
                )}
                {movie.directors?.length > 0 && (
                  <div>
                    <p className="eyebrow mb-2 flex items-center gap-1.5">
                      <Clapperboard className="w-3.5 h-3.5" /> Direção
                    </p>
                    <p className="text-foreground/90">{movie.directors.join(", ")}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {movie.cast_details && movie.cast_details.length > 0 && (
        <div className="shell mt-10">
          <CastRow cast={movie.cast_details} />
        </div>
      )}

      {showTrailer && movie.trailer_url && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/90 p-4 animate-fade-in" onClick={() => setShowTrailer(false)}>
          <div className="w-full max-w-4xl" onClick={(e) => e.stopPropagation()}>
            <div className="relative aspect-video overflow-hidden rounded-xl border border-border">
              <iframe src={movie.trailer_url} title="Trailer" className="h-full w-full" allow="autoplay; fullscreen; encrypted-media" allowFullScreen />
            </div>
            <button onClick={() => setShowTrailer(false)} className="mt-3 inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground">
              <ArrowLeft className="w-4 h-4" /> Fechar
            </button>
          </div>
        </div>
      )}

      {similar.length > 0 && (
        <div className="mt-12">
          <ContentRow title="Conteúdos semelhantes" items={similar} type="movie" onToast={(t) => toast(t)} />
        </div>
      )}
    </div>
  );
}