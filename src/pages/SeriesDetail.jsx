const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Plus, Check, Star, Calendar, Users, Clapperboard, Tv as TvIcon, ArrowLeft } from "lucide-react";

import { useProfile } from "@/lib/ProfileContext";
import ContentRow from "@/components/streaming/ContentRow";
import { tmdb } from "@/lib/tmdb";
import { isSafeContentId } from "@/lib/security";
import { toast } from "@/components/ui/use-toast";
import { cn } from "@/lib/utils";

export default function SeriesDetail() {
  const id = window.location.pathname.split("/").pop();
  const { activeProfile } = useProfile();
  const [series, setSeries] = useState(null);
  const [seasons, setSeasons] = useState([]);
  const [episodes, setEpisodes] = useState([]);
  const [selectedSeason, setSelectedSeason] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [fav, setFav] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        if (!isSafeContentId(id)) { setSeries(null); return; }
        let s;
        if (id.startsWith("local_")) {
          const entityId = id.replace("local_", "");
          s = await db.entities.Series.get(entityId);
          s = { ...s, id };
        } else {
          s = await tmdb.seriesDetail(id);
          const seas = s.seasons || [];
          setSeasons(seas);
          if (seas[0]) {
            setSelectedSeason(seas[0]);
            const seasonData = await tmdb.season(id, seas[0].season_number);
            setEpisodes(seasonData.episodes);
          }
          try {
            const sim = await tmdb.similarSeries(id);
            setSimilar(sim);
          } catch {}
        }
        setSeries(s);
        if (activeProfile) {
          const f = await db.entities.Favorite.filter({ profile_id: activeProfile.id, content_id: String(id) }, "-created_date", 1);
          setFav(!!f.length);
        }
      } catch (e) {} finally { setLoading(false); }
    })();
  }, [id, activeProfile]);

  const loadSeason = async (seas) => {
    setSelectedSeason(seas);
    try {
      const seasonData = await tmdb.season(id, seas.season_number);
      setEpisodes(seasonData.episodes);
    } catch {}
  };

  const toggleFav = async () => {
    if (!activeProfile) return toast({ title: "Selecione um perfil" });
    if (fav) {
      const ex = await db.entities.Favorite.filter({ profile_id: activeProfile.id, content_id: String(id) }, "-created_date", 1);
      if (ex[0]) await db.entities.Favorite.delete(ex[0].id);
      setFav(false);
    } else {
      await db.entities.Favorite.create({ profile_id: activeProfile.id, content_type: "series", content_id: String(id), content_title: series.title, content_poster: series.poster_url });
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

  if (!series) return <div className="py-32 text-center text-sm text-muted-foreground">Série não encontrada.</div>;

  return (
    <div className="pb-16">
      <div className="relative overflow-hidden border-b border-border">
        {series.banner_url && (
          <div className="absolute inset-0">
            <img src={series.banner_url} alt="" className="h-full w-full object-cover opacity-35" />
            <div className="absolute inset-0 bg-background/75" />
          </div>
        )}

        <div className="shell relative py-8 sm:py-12">
          <Link
            to="/series"
            className="inline-flex items-center gap-2 text-[13px] text-muted-foreground transition-colors hover:text-foreground"
          >
            <ArrowLeft className="w-4 h-4" /> Voltar
          </Link>

          <div className="mt-6 grid gap-6 sm:gap-8 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-12">
            <div className="mx-auto w-40 sm:w-52 lg:mx-0 lg:w-full">
              <div className="aspect-[2/3] overflow-hidden rounded-xl border border-border bg-secondary">
                {series.poster_url && <img src={series.poster_url} alt={series.title} className="h-full w-full object-cover" />}
              </div>
            </div>

            <div>
              <span className="eyebrow inline-flex items-center gap-1.5">
                <TvIcon className="w-3.5 h-3.5" /> Série
              </span>

              <h1 className="mt-3 font-heading text-3xl font-semibold leading-[1.02] tracking-display text-balance sm:text-4xl lg:text-5xl">
                {series.title}
              </h1>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-muted-foreground">
                {series.rating_score ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                    <Star className="w-3.5 h-3.5 text-primary" fill="currentColor" />
                    {Number(series.rating_score).toFixed(1)}
                  </span>
                ) : null}
                {series.year && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> {series.year}{series.end_year ? `–${series.end_year}` : ""}
                  </span>
                )}
                {series.seasons_count ? <span>{series.seasons_count} temporadas</span> : null}
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-2.5">
                {(episodes[0] || series.stream_url) && (
                  <Link
                    to={`/assistir/series/${series.id}?temp=${selectedSeason?.season_number || 1}&ep=1`}
                    className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    <Play className="w-4 h-4" fill="currentColor" /> Assistir
                  </Link>
                )}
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
              </div>

              {series.synopsis && (
                <p className="mt-6 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                  {series.synopsis}
                </p>
              )}

              <div className="mt-8 grid max-w-2xl gap-6 border-t border-border pt-6 text-sm sm:grid-cols-3">
                {series.genres?.length > 0 && (
                  <div>
                    <p className="eyebrow mb-2">Gêneros</p>
                    <p className="text-foreground/90">{series.genres.join(", ")}</p>
                  </div>
                )}
                {series.creators?.length > 0 && (
                  <div>
                    <p className="eyebrow mb-2 flex items-center gap-1.5"><Clapperboard className="w-3.5 h-3.5" /> Criação</p>
                    <p className="text-foreground/90">{series.creators.join(", ")}</p>
                  </div>
                )}
                {series.cast?.length > 0 && (
                  <div>
                    <p className="eyebrow mb-2 flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Elenco</p>
                    <p className="text-foreground/90">{series.cast.slice(0, 4).join(", ")}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {seasons.length > 0 && (
        <div className="shell mt-10">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <h2 className="font-heading text-xl font-semibold tracking-[-0.02em]">Episódios</h2>
            <select
              value={selectedSeason?.season_number || ""}
              onChange={(e) => loadSeason(seasons.find((s) => s.season_number === Number(e.target.value)))}
              className="h-9 rounded-lg border border-border bg-surface px-3 text-sm text-foreground outline-none transition-colors hover:border-foreground/20 focus:border-primary/70"
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.season_number}>Temporada {s.season_number}</option>
              ))}
            </select>
          </div>

          <div className="divide-y divide-border border-y border-border">
            {episodes.map((ep) => (
              <Link
                key={ep.id}
                to={`/assistir/series/${series.id}?temp=${ep.season_number}&ep=${ep.episode_number}`}
                className="group flex gap-4 px-1 py-4 transition-colors hover:bg-secondary/40"
              >
                <div className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-md border border-border bg-secondary sm:w-40">
                  {ep.thumbnail_url && <img src={ep.thumbnail_url} alt="" className="h-full w-full object-cover" />}
                  <div className="absolute inset-0 flex items-center justify-center bg-background/50 opacity-0 transition-opacity group-hover:opacity-100">
                    <Play className="w-7 h-7" fill="currentColor" />
                  </div>
                </div>
                <div className="min-w-0 flex-1 py-1">
                  <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground">
                    T{ep.season_number} · EP {ep.episode_number}
                  </p>
                  <p className="mt-1 truncate text-sm font-medium">{ep.title}</p>
                  {ep.description && (
                    <p className="mt-1 line-clamp-2 text-[13px] text-muted-foreground">{ep.description}</p>
                  )}
                  {ep.duration_minutes && (
                    <p className="mt-1 text-[11px] text-muted-foreground">{ep.duration_minutes} min</p>
                  )}
                </div>
              </Link>
            ))}
            {episodes.length === 0 && (
              <p className="py-8 text-center text-sm text-muted-foreground">Nenhum episódio disponível.</p>
            )}
          </div>
        </div>
      )}

      {similar.length > 0 && (
        <div className="mt-12">
          <ContentRow title="Conteúdos semelhantes" items={similar} type="series" onToast={(t) => toast(t)} />
        </div>
      )}
    </div>
  );
}