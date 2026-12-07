const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, ArrowRight } from "lucide-react";

import { useProfile } from "@/lib/ProfileContext";
import Hero from "@/components/streaming/Hero";
import ContentRow from "@/components/streaming/ContentRow";
import ApkBanner from "@/components/streaming/ApkBanner";
import { tmdb } from "@/lib/tmdb";
import { toast } from "@/components/ui/use-toast";

export default function Home() {
  const { activeProfile } = useProfile();
  const [data, setData] = useState({
    trending: [],
    movies: [],
    series: [],
    topMovies: [],
    topSeries: [],
    upcoming: [],
    channels: [],
    localMovies: [],
    localSeries: [],
    continueWatching: [],
    myList: [],
  });
  const [loading, setLoading] = useState(true);

  const notify = (t) => toast(t);

  useEffect(() => {
    (async () => {
      try {
        const [trending, movies, series, topMovies, topSeries, upcoming, channels, localMovies, localSeries] = await Promise.all([
          tmdb.trending(),
          tmdb.popularMovies(),
          tmdb.popularSeries(),
          tmdb.topRatedMovies(),
          tmdb.topRatedSeries(),
          tmdb.upcomingMovies(),
          db.entities.Channel.filter({ status: "online" }, "order", 20).catch(() => []),
          db.entities.Movie.filter({ published: true }, "-updated_date", 30).catch(() => []),
          db.entities.Series.filter({ published: true }, "-updated_date", 30).catch(() => []),
        ]);
        const mappedLocalMovies = localMovies.map((m) => ({ ...m, id: m.tmdb_id || `local_${m.id}`, type: "movie" }));
        const mappedLocalSeries = localSeries.map((s) => ({ ...s, id: s.tmdb_id || `local_${s.id}`, type: "series" }));
        setData({
          trending,
          movies,
          series,
          topMovies,
          topSeries,
          upcoming,
          channels,
          localMovies: mappedLocalMovies,
          localSeries: mappedLocalSeries,
          continueWatching: [],
          myList: [],
        });
      } catch (e) {
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!activeProfile) {
      setData((d) => ({ ...d, continueWatching: [], myList: [] }));
      return;
    }
    (async () => {
      try {
        const [history, favs] = await Promise.all([
          db.entities.WatchHistory.filter({ profile_id: activeProfile.id }, "-last_watched_at", 20),
          db.entities.Favorite.filter({ profile_id: activeProfile.id }, "-created_date", 30),
        ]);
        setData((d) => ({
          ...d,
          continueWatching: history.filter((h) => h.progress_seconds < (h.duration_seconds || Infinity) * 0.95),
          myList: favs.map((f) => ({
            id: f.content_id,
            title: f.content_title,
            poster_url: f.content_poster,
            type: f.content_type === "series" ? "series" : "movie",
            _fav: true,
          })),
        }));
      } catch (e) {}
    })();
  }, [activeProfile]);

  if (loading) return <SkeletonHome />;

  const { trending, movies, series, topMovies, topSeries, channels, localMovies, localSeries, continueWatching, myList } = data;
  const featured = trending.slice(0, 5);

  return (
    <div className="pb-4">
      <Hero items={featured} />

      <div className="mt-8">
        <ApkBanner />

        {activeProfile && continueWatching.length > 0 && (
          <ContinueRow items={continueWatching} />
        )}

        {activeProfile && myList.length > 0 && (
          <ContentRow title="Minha Lista" items={myList} type="movie" onToast={notify} viewAllTo="/minha-lista" />
        )}

        {localMovies.length > 0 && (
          <ContentRow title="Catálogo Noturn — Filmes" items={localMovies} type="movie" onToast={notify} />
        )}

        {localSeries.length > 0 && (
          <ContentRow title="Catálogo Noturn — Séries" items={localSeries} type="series" onToast={notify} />
        )}

        <ContentRow title="Em Alta Agora" items={trending.slice(0, 20)} type="movie" onToast={notify} />

        <ContentRow title="Filmes Populares" items={movies} type="movie" onToast={notify} viewAllTo="/filmes" />

        <ContentRow title="Séries Populares" items={series} type="series" onToast={notify} viewAllTo="/series" />

        <ContentRow title="Melhores Avaliados — Filmes" items={topMovies} type="movie" onToast={notify} />

        <ContentRow title="Melhores Avaliados — Séries" items={topSeries} type="series" onToast={notify} />

        {channels.length > 0 && (
          <ChannelsPreview channels={channels} />
        )}
      </div>
    </div>
  );
}

function ContinueRow({ items }) {
  return (
    <section className="mb-10 sm:mb-12">
      <div className="mb-4 px-4 sm:px-6 lg:px-10">
        <h2 className="font-heading text-lg font-semibold tracking-[-0.02em] sm:text-xl">Continue assistindo</h2>
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-2 sm:gap-4 sm:px-6 lg:px-10">
        {items.map((h) => {
          const pct = h.duration_seconds ? Math.min(100, (h.progress_seconds / h.duration_seconds) * 100) : 0;
          const path = h.content_type === "episode" || h.content_type === "series"
            ? `/assistir/series/${h.content_id}?temp=${h.season_number || 1}&ep=${h.episode_number || 1}`
            : `/assistir/movie/${h.content_id}`;
          return (
            <Link
              key={h.id}
              to={path}
              className="group block w-[146px] shrink-0 sm:w-[166px] md:w-[186px]"
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-border bg-secondary transition-colors group-hover:border-foreground/25">
                {h.content_poster && (
                  <img src={h.content_poster} alt="" className="h-full w-full object-cover" />
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-background/0 opacity-0 transition-all duration-300 group-hover:bg-background/45 group-hover:opacity-100">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full border border-foreground/30 bg-background/70">
                    <Play className="ml-0.5 w-4 h-4" fill="currentColor" />
                  </span>
                </div>
                <div className="absolute inset-x-0 bottom-0 h-[3px] bg-background/50">
                  <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <p className="truncate text-[13px] font-medium">{h.content_title}</p>
                <span className="shrink-0 text-[11px] tabular-nums text-muted-foreground">{Math.round(pct)}%</span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

function ChannelsPreview({ channels }) {
  return (
    <section className="mb-10 sm:mb-12">
      <div className="mb-4 flex items-end justify-between gap-4 px-4 sm:px-6 lg:px-10">
        <h2 className="font-heading text-lg font-semibold tracking-[-0.02em] sm:text-xl">TV ao vivo</h2>
        <Link to="/tv" className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground">
          Ver tudo <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto no-scrollbar px-4 pb-2 sm:gap-4 sm:px-6 lg:px-10">
        {channels.slice(0, 12).map((c) => (
          <Link key={c.id} to={`/canal/${c.id}`} className="group w-[168px] shrink-0 sm:w-[188px]">
            <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg border border-border bg-secondary p-5 transition-colors group-hover:border-foreground/25">
              {c.logo_url ? (
                <img src={c.logo_url} alt={c.name} className="max-h-full max-w-full object-contain" />
              ) : (
                <span className="font-heading text-lg font-medium">{c.name}</span>
              )}
            </div>
            <div className="mt-2.5 flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              <p className="truncate text-[13px] font-medium">{c.name}</p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function SkeletonHome() {
  return (
    <div>
      <div className="border-b border-border">
        <div className="shell grid gap-8 py-8 lg:grid-cols-2 lg:items-center lg:py-16">
          <div className="space-y-4">
            <div className="h-3 w-24 animate-pulse rounded bg-secondary" />
            <div className="h-12 w-4/5 animate-pulse rounded bg-secondary" />
            <div className="h-20 w-full max-w-md animate-pulse rounded bg-secondary" />
            <div className="h-11 w-40 animate-pulse rounded bg-secondary" />
          </div>
          <div className="aspect-[16/10] animate-pulse rounded-xl bg-secondary" />
        </div>
      </div>
      <div className="mt-8 space-y-10">
        {[1, 2, 3].map((i) => (
          <div key={i} className="px-4 sm:px-6 lg:px-10">
            <div className="mb-4 h-5 w-40 animate-pulse rounded bg-secondary" />
            <div className="flex gap-4 overflow-hidden">
              {Array.from({ length: 7 }).map((_, j) => (
                <div key={j} className="aspect-[2/3] w-[146px] shrink-0 animate-pulse rounded-lg bg-secondary sm:w-[166px]" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}