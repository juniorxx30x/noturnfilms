const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState, useRef } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import { ArrowLeft, Info, AlertTriangle, SkipForward, Lock, Star, Calendar, Play } from "lucide-react";

import { useProfile } from "@/lib/ProfileContext";
import { tmdb, embedUrl } from "@/lib/tmdb";
import { toEmbedStream } from "@/lib/stream";
import { isSafeContentId } from "@/lib/security";
import { AdShieldButton, useAdShield } from "@/components/adshield/AdShield";

export default function Watch() {
  const { type, id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { activeProfile } = useProfile();
  const { getSandbox } = useAdShield();
  const temp = parseInt(params.get("temp") || "1", 10);
  const ep = parseInt(params.get("ep") || "1", 10);

  const [content, setContent] = useState(null);
  const [episode, setEpisode] = useState(null);
  const [nextEp, setNextEp] = useState(null);
  const [warning, setWarning] = useState(true);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);
  const lastSave = useRef(0);

  useEffect(() => {
    (async () => {
      setLoading(true);
      setUnauthorized(false);
      if (!isSafeContentId(id)) { setContent(null); setLoading(false); return; }
      try {
        const settings = await db.entities.SiteSettings.list("-updated_date", 1);
        setWarning(settings[0]?.player_browser_warning !== false);
      } catch (e) {}

      try {
        if (type === "movie") {
          let m;
          let customStream = null;
          if (id.startsWith("local_")) {
            const entityId = id.replace("local_", "");
            m = await db.entities.Movie.get(entityId);
            customStream = m.stream_url || null;
          } else {
            m = await tmdb.movieDetail(id);
            try {
              const custom = await db.entities.Movie.filter({ tmdb_id: String(id) }, "-updated_date", 1);
              if (custom[0]?.stream_url) customStream = custom[0].stream_url;
            } catch (e) {}
          }
          setContent({ kind: "movie", title: m.title, banner: m.banner_url, poster: m.poster_url, tmdb_id: m.tmdb_id, duration_minutes: m.duration_minutes, year: m.year, rating: m.rating_score, stream_url: customStream });
          recordHistory({ content_type: "movie", content_id: String(id), content_title: m.title, content_poster: m.poster_url, duration_seconds: (m.duration_minutes || 0) * 60 });
        } else if (type === "serie" || type === "series") {
          let s;
          let customStream = null;
          if (id.startsWith("local_")) {
            const entityId = id.replace("local_", "");
            s = await db.entities.Series.get(entityId);
            customStream = s.stream_url || null;
            setContent({ kind: "series", title: s.title, seriesTitle: s.title, seriesId: id, banner: s.banner_url, poster: s.poster_url, tmdb_id: null, year: s.year, rating: s.rating_score, stream_url: customStream });
            recordHistory({ content_type: "episode", content_id: String(id), content_title: s.title, content_poster: s.poster_url, season_number: temp, episode_number: ep, duration_seconds: 0 });
          } else {
            s = await tmdb.seriesDetail(id);
            try {
              const custom = await db.entities.Series.filter({ tmdb_id: String(id) }, "-updated_date", 1);
              if (custom[0]?.stream_url) customStream = custom[0].stream_url;
            } catch (e) {}
            const seasonData = await tmdb.season(id, temp);
            const current = seasonData.episodes.find((e) => e.episode_number === ep) || seasonData.episodes[0];
            setEpisode(current);
            const next = seasonData.episodes.find((e) => e.episode_number === (current?.episode_number || 0) + 1);
            setNextEp(next);
            setContent({ kind: "series", title: `${s.title} — T${temp}:EP${ep}`, seriesTitle: s.title, seriesId: id, banner: current?.thumbnail_url || s.banner_url, poster: s.poster_url, tmdb_id: s.tmdb_id, year: s.year, rating: s.rating_score, stream_url: customStream });
            recordHistory({ content_type: "episode", content_id: String(id), content_title: `${s.title} T${temp}:EP${ep}`, content_poster: s.poster_url, season_number: temp, episode_number: ep, duration_seconds: (current?.duration_minutes || 0) * 60 });
          }
        } else if (type === "channel") {
          const c = await db.entities.Channel.get(id);
          setContent({ kind: "channel", title: c.name, banner: c.logo_url, stream_url: c.stream_url, authorized: c.is_authorized });
          if (!c.is_authorized) setUnauthorized(true);
          recordHistory({ content_type: "channel", content_id: id, content_title: c.name, content_poster: c.logo_url, duration_seconds: 0 });
        }
      } catch (e) {} finally { setLoading(false); }
    })();
  }, [type, id, temp, ep]);

  const recordHistory = async (data) => {
    if (!activeProfile) return;
    try {
      const existing = await db.entities.WatchHistory.filter({ profile_id: activeProfile.id, content_id: String(id) }, "-last_watched_at", 1);
      const payload = { ...data, profile_id: activeProfile.id, last_watched_at: new Date().toISOString() };
      if (existing[0]) {
        await db.entities.WatchHistory.update(existing[0].id, payload);
      } else {
        await db.entities.WatchHistory.create(payload);
      }
    } catch (e) {}
  };

  const goNext = () => {
    if (nextEp) navigate(`/assistir/series/${id}?temp=${temp}&ep=${nextEp.episode_number}`);
  };

  if (loading) return <div className="h-[70vh] flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  const isChannel = type === "channel";
  const embed = !isChannel ? (content?.stream_url ? toEmbedStream(content.stream_url) : embedUrl(content?.tmdb_id, type === "serie" || type === "series" ? temp : null, type === "serie" || type === "series" ? ep : null)) : null;
  const channelStream = isChannel && content?.stream_url && content?.stream_url.includes(".");

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6">
      <div className="mx-auto max-w-6xl">
        <Link to={type === "serie" || type === "series" ? `/serie/${id}` : type === "channel" ? "/tv" : `/filme/${id}`} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-3">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Link>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {warning ? (
            <div className="flex min-w-0 items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm text-warning">
              <Info className="w-4 h-4 shrink-0" />
              <span className="min-w-0">
                Proteção ativa. Se o vídeo não carregar, desative o escudo ou libere o domínio nos confiáveis.
              </span>
            </div>
          ) : (
            <span />
          )}
          <AdShieldButton />
        </div>

        {unauthorized ? (
          <div className="aspect-video rounded-xl border border-border bg-card flex flex-col items-center justify-center text-center p-6">
            <Lock className="w-10 h-10 text-muted-foreground mb-3" />
            <h2 className="text-xl font-semibold">Transmissão não autorizada</h2>
            <p className="text-muted-foreground text-sm max-w-md mt-2">
              Este canal não está liberado para exibição. Apenas transmissões legalmente autorizadas pelo administrador podem ser reproduzidas.
            </p>
          </div>
        ) : embed ? (
          <div className="relative aspect-video overflow-hidden rounded-xl border border-border bg-black">
            <iframe
              src={embed}
              title={content?.title}
              className="w-full h-full"
              allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
              allowFullScreen
              referrerPolicy="origin"
              sandbox={getSandbox(embed)}
            />
          </div>
        ) : channelStream ? (
          <div className="relative aspect-video rounded-xl overflow-hidden bg-black ring-1 ring-border">
            <iframe src={content.stream_url} title={content?.title} className="w-full h-full" allow="autoplay; fullscreen; encrypted-media" allowFullScreen referrerPolicy="origin" sandbox={getSandbox(content.stream_url)} />
          </div>
        ) : (
          <div className="aspect-video rounded-xl border border-border bg-card flex flex-col items-center justify-center text-center p-6">
            <AlertTriangle className="w-10 h-10 text-muted-foreground mb-3" />
            <h2 className="text-xl font-semibold">Conteúdo indisponível</h2>
            <p className="text-muted-foreground text-sm max-w-md mt-2">
              A fonte de reprodução ainda não foi configurada para este título.
            </p>
          </div>
        )}

        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="truncate font-heading text-lg font-semibold tracking-[-0.02em]">{content?.title}</h1>
            {!isChannel && content && (
              <div className="flex items-center gap-3 mt-1 text-sm text-muted-foreground">
                {content.rating && <span className="flex items-center gap-1 font-medium text-foreground"><Star className="w-3.5 h-3.5 text-primary" fill="currentColor" /> {Number(content.rating).toFixed(1)}</span>}
                {content.year && <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {content.year}</span>}
              </div>
            )}
            {nextEp && <p className="text-sm text-muted-foreground mt-1">Próximo: T{temp}:EP{nextEp.episode_number} — {nextEp.title || ""}</p>}
          </div>
          {nextEp && (
            <button onClick={goNext} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">
              <SkipForward className="w-4 h-4" /> Próximo
            </button>
          )}
        </div>
      </div>
    </div>
  );
}