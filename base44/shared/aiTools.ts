const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

// Ferramentas reais que a IA aciona. O modelo decide quais usar; o backend executa.

import { tmdbGet, IMG, MOVIE_GENRE_NAMES, TV_GENRE_NAMES } from "./tmdb.ts";
import { searchCatalog, toItem } from "./catalog.ts";

export const TOOL_NAMES = [
  "searchCatalog",
  "getMovieDetails",
  "getSeriesDetails",
  "findSimilar",
  "getUserPreferences",
  "getWatchHistory",
  "getFavorites",
  "createSupportTicket",
];

function detailItem(raw, type, extra = {}) {
  const names = type === "series" ? TV_GENRE_NAMES : MOVIE_GENRE_NAMES;
  const title = raw.title || raw.name || "";
  const year = (raw.release_date || raw.first_air_date || "").slice(0, 4);
  return {
    id: String(raw.id),
    type,
    title,
    year: year ? Number(year) : null,
    rating: raw.vote_average ? Number(Number(raw.vote_average).toFixed(1)) : null,
    genres: (raw.genres || []).map((g) => g.name).filter(Boolean).slice(0, 4),
    overview: (raw.overview || "").slice(0, 400),
    poster: raw.poster_path ? `${IMG}/w342${raw.poster_path}` : null,
    runtime: raw.runtime || null,
    seasons: raw.number_of_seasons || null,
    cast: (raw.credits?.cast || []).slice(0, 6).map((c) => c.name),
    directors: (raw.credits?.crew || []).filter((c) => c.job === "Director").map((c) => c.name).slice(0, 2),
    creators: (raw.created_by || []).map((c) => c.name).slice(0, 2),
    ...extra,
  };
}

async function findByTitle(title, type) {
  if (!title) return null;
  const path = type === "series" ? "/search/tv" : "/search/movie";
  const data = await tmdbGet(path, { query: title, page: 1, include_adult: "false" }).catch(() => null);
  const first = (data?.results || [])[0];
  return first ? { id: String(first.id), title: first.title || first.name } : null;
}

// Descobre o título de referência mesmo sem o tipo informado (filme ou série).
async function resolveTitle(title, type) {
  const norm = (v) => String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const data = await tmdbGet("/search/multi", { query: title, page: 1, include_adult: "false" }).catch(() => null);
  const results = (data?.results || []).filter((r) => r.media_type === "movie" || r.media_type === "tv");
  const matchesType = (r) =>
    !type || (type === "series" ? r.media_type === "tv" : r.media_type === "movie");
  const pick =
    results.find((r) => matchesType(r) && norm(r.title || r.name) === norm(title)) ||
    results.find((r) => matchesType(r)) ||
    results[0];
  if (!pick) return null;
  return {
    id: String(pick.id),
    type: pick.media_type === "tv" ? "series" : "movie",
    title: pick.title || pick.name,
  };
}

export async function runTool(base44, name, args = {}) {
  switch (name) {
    case "searchCatalog": {
      const items = await searchCatalog(base44, args);
      if (items.length) return { tool: name, args, count: items.length, items };
      // segunda tentativa com termos reduzidos
      const retry = String(args.query || "").split(/\s+/).filter((w) => w.length > 3)[0];
      if (retry && retry.toLowerCase() !== String(args.query || "").toLowerCase()) {
        const again = await searchCatalog(base44, { ...args, query: retry });
        return { tool: name, args, count: again.length, items: again, retried_with: retry };
      }
      return { tool: name, args, count: 0, items: [] };
    }

    case "getMovieDetails": {
      let id = args.id ? String(args.id) : null;
      if (!id && args.title) id = (await findByTitle(args.title, "movie"))?.id || null;
      if (!id) return { tool: name, error: "filme não encontrado" };
      const raw = await tmdbGet(`/movie/${id}`, { append_to_response: "credits" }).catch(() => null);
      if (!raw) return { tool: name, error: "filme não encontrado" };
      return { tool: name, item: detailItem(raw, "movie") };
    }

    case "getSeriesDetails": {
      let id = args.id ? String(args.id) : null;
      if (!id && args.title) id = (await findByTitle(args.title, "series"))?.id || null;
      if (!id) return { tool: name, error: "série não encontrada" };
      const raw = await tmdbGet(`/tv/${id}`, { append_to_response: "credits" }).catch(() => null);
      if (!raw) return { tool: name, error: "série não encontrada" };
      return { tool: name, item: detailItem(raw, "series") };
    }

    case "findSimilar": {
      let type = args.type === "series" || args.type === "movie" ? args.type : null;
      let id = args.id ? String(args.id) : null;
      const reference = String(args.title || args.query || "").trim();

      if (!id && reference) {
        const found = await resolveTitle(reference, type);
        if (found) {
          id = found.id;
          type = found.type;
        }
      }
      if (!id) return { tool: name, error: "título de referência não encontrado", reference };

      const kind = type || "movie";
      const similarPath = kind === "series" ? `/tv/${id}/similar` : `/movie/${id}/similar`;
      const data = await tmdbGet(similarPath, { page: 1 }).catch(() => null);
      let items = (data?.results || []).map((r) => toItem(r, kind)).filter(Boolean).slice(0, 12);

      // Sem "parecidos" cadastrados: usa gêneros e palavras-chave da referência.
      if (!items.length) {
        const detail = await tmdbGet(kind === "series" ? `/tv/${id}` : `/movie/${id}`, { append_to_response: "keywords" }).catch(() => null);
        const genreIds = (detail?.genres || []).map((g) => g.id).slice(0, 3);
        const kwIds = [
          ...(detail?.keywords?.keywords || []),
          ...(detail?.keywords?.results || []),
        ].slice(0, 3).map((k) => k.id);
        const params = { sort_by: "popularity.desc", page: 1 };
        if (kwIds.length) params.with_keywords = kwIds.join("|");
        if (genreIds.length) params.with_genres = genreIds.join("|");
        const discover = await tmdbGet(kind === "series" ? "/discover/tv" : "/discover/movie", params).catch(() => null);
        items = (discover?.results || []).map((r) => toItem(r, kind)).filter(Boolean).slice(0, 12);
      }

      return { tool: name, reference: reference || id, type: kind, count: items.length, items };
    }

    case "getUserPreferences": {
      const memories = await db.entities.AiMemory.list("-weight", 40).catch(() => []);
      return { tool: name, count: memories.length, preferences: memories.map((m) => ({ kind: m.kind, label: m.label, weight: m.weight })) };
    }

    case "getWatchHistory": {
      const limit = Math.min(Number(args.limit) || 10, 20);
      const rows = await db.entities.WatchHistory.filter({}, "-last_watched_at", limit).catch(() => []);
      return {
        tool: name,
        count: rows.length,
        history: rows.map((r) => ({ title: r.content_title, type: r.content_type, id: r.content_id, season: r.season_number, episode: r.episode_number })),
      };
    }

    case "getFavorites": {
      const limit = Math.min(Number(args.limit) || 10, 20);
      const rows = await db.entities.Favorite.list("-created_date", limit).catch(() => []);
      return { tool: name, count: rows.length, favorites: rows.map((f) => ({ title: f.content_title, type: f.content_type, id: f.content_id })) };
    }

    case "createSupportTicket": {
      const subject = String(args.subject || "").slice(0, 120);
      const description = String(args.description || "").slice(0, 2000);
      if (!subject) return { tool: name, error: "assunto obrigatório" };
      const ticket = await db.entities.SupportTicket.create({
        subject,
        category: String(args.category || "outros").slice(0, 40),
        status: "open",
        priority: "medium",
        ai_handoff: true,
      });
      await db.entities.SupportMessage.create({ ticket_id: ticket.id, sender: "user", content: description || subject });
      return { tool: name, ok: true, ticket_id: ticket.id, protocol: String(ticket.id).slice(-6) };
    }

    default:
      return { tool: name, error: "ferramenta desconhecida" };
  }
}