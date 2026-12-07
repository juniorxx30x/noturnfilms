const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

// TMDB API client — busca os dados reais do catálogo.
// O token do TMDB vive apenas no backend (função tmdbProxy); nada de credencial no navegador.

const IMG = "https://image.tmdb.org/t/p";
const CACHE_TTL = 60000;
const _cache = new Map();

export const tmdbImage = (path, size = "w500") =>
  path ? `${IMG}/${size}${path}` : null;
export const tmdbBackdrop = (path, size = "w1280") =>
  path ? `${IMG}/${size}${path}` : null;

async function tmdbFetch(path, params = {}) {
  const key = `${path}|${JSON.stringify(params)}`;
  const hit = _cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL) return hit.data;

  let res;
  try {
    res = await db.functions.invoke("tmdbProxy", { path, params });
  } catch (err) {
    const body = err?.response?.data || {};
    const messages = {
      unauthorized: "O catálogo está temporariamente indisponível: a chave do TMDB foi recusada.",
      rate_limited: "Muitas consultas ao catálogo agora. Tente novamente em instantes.",
      unavailable: "O catálogo está fora do ar no momento. Tente novamente em instantes.",
    };
    throw new Error(messages[body.kind] || body.error || "Não foi possível carregar o catálogo.");
  }
  const data = res?.data?.data;
  if (!data) throw new Error("Não foi possível carregar o catálogo.");

  if (_cache.size > 150) _cache.delete(_cache.keys().next().value);
  _cache.set(key, { at: Date.now(), data });
  return data;
}

function genreNames(ids, genreMap) {
  if (!ids) return [];
  return ids.map((id) => genreMap[id]).filter(Boolean);
}

export function normalizeMovie(m, genreMap) {
  return {
    id: m.id,
    tmdb_id: String(m.id),
    imdb_id: m.imdb_id || null,
    title: m.title || m.name || m.original_title || "Sem título",
    synopsis: m.overview || "",
    poster_url: tmdbImage(m.poster_path, "w500"),
    banner_url: tmdbBackdrop(m.backdrop_path || m.poster_path, "original"),
    year: m.release_date ? new Date(m.release_date).getFullYear() : null,
    duration_minutes: m.runtime || null,
    rating_score: m.vote_average || null,
    genres: genreNames(m.genre_ids, genreMap),
    cast: [],
    directors: [],
    featured: false,
    published: true,
    type: "movie",
  };
}

export function normalizeSeries(s, genreMap) {
  return {
    id: s.id,
    tmdb_id: String(s.id),
    imdb_id: s.imdb_id || null,
    title: s.title || s.name || s.original_name || "Sem título",
    synopsis: s.overview || "",
    poster_url: tmdbImage(s.poster_path, "w500"),
    banner_url: tmdbBackdrop(s.backdrop_path || s.poster_path, "original"),
    year: s.first_air_date ? new Date(s.first_air_date).getFullYear() : null,
    end_year: s.last_air_date ? new Date(s.last_air_date).getFullYear() : null,
    rating_score: s.vote_average || null,
    genres: genreNames(s.genre_ids, genreMap),
    cast: [],
    creators: [],
    seasons_count: s.number_of_seasons || null,
    featured: false,
    published: true,
    type: "series",
  };
}

let _genreMap = null;
async function getGenreMap() {
  if (_genreMap) return _genreMap;
  const [movie, tv] = await Promise.all([
    tmdbFetch("/genre/movie/list"),
    tmdbFetch("/genre/tv/list"),
  ]);
  _genreMap = {};
  [...movie.genres, ...tv.genres].forEach((g) => (_genreMap[g.id] = g.name));
  return _genreMap;
}

export const tmdb = {
  trending: async (page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/trending/all/week", { page }),
      getGenreMap(),
    ]);
    return data.results
      .filter((r) => r.media_type === "movie" || r.media_type === "tv")
      .map((item) =>
        item.media_type === "tv" ? normalizeSeries(item, genreMap) : normalizeMovie(item, genreMap)
      );
  },

  popularMovies: async (page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/movie/popular", { page }),
      getGenreMap(),
    ]);
    return data.results.map((m) => normalizeMovie(m, genreMap));
  },

  popularSeries: async (page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/tv/popular", { page }),
      getGenreMap(),
    ]);
    return data.results.map((s) => normalizeSeries(s, genreMap));
  },

  topRatedMovies: async (page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/movie/top_rated", { page }),
      getGenreMap(),
    ]);
    return data.results.map((m) => normalizeMovie(m, genreMap));
  },

  topRatedSeries: async (page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/tv/top_rated", { page }),
      getGenreMap(),
    ]);
    return data.results.map((s) => normalizeSeries(s, genreMap));
  },

  upcomingMovies: async (page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/movie/upcoming", { page }),
      getGenreMap(),
    ]);
    return data.results.map((m) => normalizeMovie(m, genreMap));
  },

  airingToday: async (page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/tv/airing_today", { page }),
      getGenreMap(),
    ]);
    return data.results.map((s) => normalizeSeries(s, genreMap));
  },

  movieDetail: async (id) => {
    const m = await tmdbFetch(`/movie/${id}`, {
      append_to_response: "credits,videos,images,release_dates",
    });
    const genreMap = await getGenreMap();
    const norm = normalizeMovie(m, genreMap);
    norm.genres = (m.genres || []).map((g) => g.name);
    norm.cast = (m.credits?.cast || []).slice(0, 12).map((c) => c.name);
    norm.cast_details = (m.credits?.cast || []).slice(0, 15).map((c) => ({
      name: c.name,
      character: c.character,
      profile_url: tmdbImage(c.profile_path, "w185"),
    }));
    norm.directors = (m.credits?.crew || []).filter((c) => c.job === "Director").map((c) => c.name);
    norm.duration_minutes = m.runtime;
    const yt = (m.videos?.results || []).find(
      (v) => v.type === "Trailer" && v.site === "YouTube"
    );
    norm.trailer_url = yt ? `https://www.youtube.com/embed/${yt.key}` : null;
    norm.imdb_id = m.imdb_id || null;
    return norm;
  },

  seriesDetail: async (id) => {
    const s = await tmdbFetch(`/tv/${id}`, {
      append_to_response: "credits,videos,images",
    });
    const genreMap = await getGenreMap();
    const norm = normalizeSeries(s, genreMap);
    norm.genres = (s.genres || []).map((g) => g.name);
    norm.cast = (s.credits?.cast || []).slice(0, 12).map((c) => c.name);
    norm.creators = (s.created_by || []).map((c) => c.name);
    norm.seasons = (s.seasons || []).filter((se) => se.season_number > 0);
    norm.seasons_count = s.number_of_seasons;
    norm.imdb_id = s.external_ids?.imdb_id || null;
    const yt = (s.videos?.results || []).find(
      (v) => v.type === "Trailer" && v.site === "YouTube"
    );
    norm.trailer_url = yt ? `https://www.youtube.com/embed/${yt.key}` : null;
    return norm;
  },

  season: async (id, seasonNumber) => {
    const data = await tmdbFetch(`/tv/${id}/season/${seasonNumber}`);
    return {
      season_number: data.season_number,
      name: data.name,
      episodes: (data.episodes || []).map((ep) => ({
        id: `ep-${id}-${data.season_number}-${ep.episode_number}`,
        episode_number: ep.episode_number,
        season_number: data.season_number,
        title: ep.name || `Episódio ${ep.episode_number}`,
        description: ep.overview || "",
        thumbnail_url: tmdbBackdrop(ep.still_path, "w500"),
        duration_minutes: ep.runtime || null,
        tmdb_id: String(id),
      })),
    };
  },

  search: async (query, page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/search/multi", { query, page }),
      getGenreMap(),
    ]);
    return data.results
      .filter((r) => r.media_type === "movie" || r.media_type === "tv")
      .map((r) =>
        r.media_type === "tv" ? normalizeSeries(r, genreMap) : normalizeMovie(r, genreMap)
      );
  },

  discoverMovies: async (params = {}, page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/discover/movie", { sort_by: "popularity.desc", page, ...params }),
      getGenreMap(),
    ]);
    return data.results.map((m) => normalizeMovie(m, genreMap));
  },

  discoverSeries: async (params = {}, page = 1) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch("/discover/tv", { sort_by: "popularity.desc", page, ...params }),
      getGenreMap(),
    ]);
    return data.results.map((s) => normalizeSeries(s, genreMap));
  },

  similarMovies: async (id) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch(`/movie/${id}/similar`),
      getGenreMap(),
    ]);
    return data.results.map((m) => normalizeMovie(m, genreMap));
  },

  similarSeries: async (id) => {
    const [data, genreMap] = await Promise.all([
      tmdbFetch(`/tv/${id}/similar`),
      getGenreMap(),
    ]);
    return data.results.map((s) => normalizeSeries(s, genreMap));
  },

  genres: async () => getGenreMap(),

  movieGenres: async () => {
    const data = await tmdbFetch("/genre/movie/list");
    return data.genres;
  },

  tvGenres: async () => {
    const data = await tmdbFetch("/genre/tv/list");
    return data.genres;
  },

  findByImdb: async (imdbId) => {
    const data = await tmdbFetch(`/find/${imdbId}`, { external_source: "imdb_id" });
    if (data.movie_results && data.movie_results.length > 0) {
      const genreMap = await getGenreMap();
      return normalizeMovie(data.movie_results[0], genreMap);
    }
    return null;
  },
};

// Embed playback URL (embedplayapi.top) — works with TMDB or IMDB ids.
export function embedUrl(tmdbId, season, episode) {
  if (!tmdbId) return null;
  if (season && episode) return `https://embedplayapi.top/embed/${tmdbId}/${season}/${episode}`;
  return `https://embedplayapi.top/embed/${tmdbId}`;
}

export async function checkStatus(tmdbId, type, season, episode) {
  try {
    const url = new URL("https://embedplayapi.top/api/status");
    url.searchParams.set("tmdb", tmdbId);
    url.searchParams.set("type", type);
    if (type === "tv") {
      url.searchParams.set("sea", season || 1);
      url.searchParams.set("epi", episode || 1);
    }
    const res = await fetch(url);
    return res.json();
  } catch {
    return null;
  }
}