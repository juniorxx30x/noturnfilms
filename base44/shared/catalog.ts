const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

// Busca real de catálogo: TMDB (fonte do catálogo exibido no site) + curadoria local.
// Nada aqui inventa disponibilidade: todo item devolvido é reproduzível no site.

import {
  tmdbGet, IMG, MOVIE_GENRE_NAMES, TV_GENRE_NAMES, MOVIE_GENRES, TV_GENRES, normalizeGenreKey,
} from "./tmdb.ts";

const norm = (v) =>
  String(v || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const STOPWORDS = new Set([
  "de", "da", "do", "das", "dos", "que", "com", "para", "por", "um", "uma", "uns", "umas",
  "o", "a", "os", "as", "e", "em", "no", "na", "nos", "nas", "me", "tem", "ter", "algo",
  "alguma", "algum", "sobre", "tipo", "quero", "queria", "ver", "assistir", "recomenda",
  "recomende", "indica", "indique", "sugere", "sugira", "filme", "filmes", "serie", "series",
  "seriezinha", "disponivel", "disponiveis", "existe", "existem", "mais", "muito", "pouco",
]);

export function significantWords(query) {
  return norm(query)
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

export function toItem(raw, type, source = "tmdb") {
  const title = raw.title || raw.name;
  if (!title || !raw.id) return null;
  const names = type === "series" ? TV_GENRE_NAMES : MOVIE_GENRE_NAMES;
  const year = (raw.release_date || raw.first_air_date || "").slice(0, 4);
  return {
    id: String(raw.id),
    type,
    title,
    year: year ? Number(year) : null,
    rating: raw.vote_average ? Number(Number(raw.vote_average).toFixed(1)) : null,
    genres: (raw.genre_ids || []).map((g) => names[g]).filter(Boolean).slice(0, 3),
    overview: (raw.overview || "").slice(0, 300),
    poster: raw.poster_path ? `${IMG}/w342${raw.poster_path}` : null,
    source,
  };
}

export function localToItem(rec, type) {
  return {
    id: rec.tmdb_id ? String(rec.tmdb_id) : `local_${rec.id}`,
    type,
    title: rec.title,
    year: rec.year || null,
    rating: rec.rating_score || null,
    genres: (rec.genres || []).slice(0, 3),
    overview: (rec.synopsis || "").slice(0, 300),
    poster: rec.poster_url || null,
    source: "curadoria",
  };
}

function dedupe(items, limit) {
  const seen = new Set();
  const out = [];
  for (const it of items) {
    if (!it) continue;
    const key = `${it.type}:${it.id}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(it);
    if (out.length >= limit) break;
  }
  return out;
}

// Curadoria do site (entidades Movie/Series). Só o que está publicado aparece.
export async function searchLocal(base44, { query, type, genre, year, limit = 12 } = {}) {
  const words = significantWords(query);
  const wantMovie = type !== "series";
  const wantSeries = type !== "movie";
  const genreKey = normalizeGenreKey(genre || (words.length === 1 ? words[0] : ""));

  const [movies, series] = await Promise.all([
    wantMovie ? db.asServiceRole.entities.Movie.filter({ published: true }, "-created_date", 300).catch(() => []) : [],
    wantSeries ? db.asServiceRole.entities.Series.filter({ published: true }, "-created_date", 300).catch(() => []) : [],
  ]);

  const matches = (rec) => {
    if (year && Number(rec.year) !== Number(year)) return false;
    if (genreKey && !(rec.genres || []).some((g) => normalizeGenreKey(g) === genreKey)) return false;
    if (!words.length) return true;
    const blob = norm([
      rec.title, rec.original_title, rec.synopsis,
      (rec.tags || []).join(" "), (rec.genres || []).join(" "),
      (rec.cast || []).join(" "), (rec.directors || []).join(" "),
    ].join(" "));
    return words.some((w) => blob.includes(w));
  };

  const out = [];
  for (const m of movies) if (matches(m)) out.push(localToItem(m, "movie"));
  for (const s of series) if (matches(s)) out.push(localToItem(s, "series"));
  return dedupe(out, limit);
}

// Busca no TMDB por título, franquia (keywords/estúdio), gênero e ano.
export async function searchTmdb({ query, type, genre, year, limit = 18 } = {}) {
  const q = String(query || "").trim();
  const words = significantWords(q);
  const wantMovie = type !== "series";
  const wantSeries = type !== "movie";
  const genreKey = normalizeGenreKey(genre || (words.length === 1 ? words[0] : ""));
  const items = [];

  const collect = (data, t) => {
    for (const raw of data?.results || []) {
      if (raw.adult) continue;
      const it = toItem(raw, t);
      if (it) items.push(it);
    }
  };

  const tasks = [];

  if (q) {
    tasks.push(
      tmdbGet("/search/multi", { query: q, page: 1, include_adult: "false" })
        .then((d) => {
          for (const r of d.results || []) {
            if (r.media_type === "movie" && wantMovie) collect({ results: [r] }, "movie");
            if (r.media_type === "tv" && wantSeries) collect({ results: [r] }, "series");
          }
        })
        .catch(() => {})
    );
  }

  // Franquia: palavras-chave e estúdio (ex.: "marvel" → MCU + Marvel Studios)
  if (words.length) {
    const term = words[0];
    tasks.push(
      Promise.all([
        tmdbGet("/search/keyword", { query: term }).catch(() => null),
        tmdbGet("/search/company", { query: term }).catch(() => null),
      ]).then(async ([kw, co]) => {
        const kwIds = (kw?.results || []).filter((k) => norm(k.name).includes(term)).slice(0, 3).map((k) => k.id);
        const coIds = (co?.results || []).filter((c) => norm(c.name).includes(term)).slice(0, 3).map((c) => c.id);
        const discovers = [];
        const base = { sort_by: "popularity.desc", page: 1 };
        if (year) {
          base["primary_release_date.gte"] = `${year}-01-01`;
          base["primary_release_date.lte"] = `${year}-12-31`;
        }
        if (kwIds.length) {
          if (wantMovie) discovers.push(tmdbGet("/discover/movie", { ...base, with_keywords: kwIds.join("|") }).then((d) => collect(d, "movie")).catch(() => {}));
          if (wantSeries) discovers.push(tmdbGet("/discover/tv", { ...base, with_keywords: kwIds.join("|") }).then((d) => collect(d, "series")).catch(() => {}));
        }
        if (coIds.length) {
          if (wantMovie) discovers.push(tmdbGet("/discover/movie", { ...base, with_companies: coIds.join("|") }).then((d) => collect(d, "movie")).catch(() => {}));
          if (wantSeries) discovers.push(tmdbGet("/discover/tv", { ...base, with_companies: coIds.join("|") }).then((d) => collect(d, "series")).catch(() => {}));
        }
        await Promise.all(discovers);
      }).catch(() => {})
    );
  }

  // Gênero explícito (ou pedido que é só um gênero: "suspense", "comédia")
  if (genreKey) {
    const mIds = MOVIE_GENRES[genreKey];
    const tIds = TV_GENRES[genreKey];
    if (wantMovie && mIds) {
      tasks.push(tmdbGet("/discover/movie", { sort_by: "popularity.desc", page: 1, with_genres: String(mIds), "vote_count.gte": "40" }).then((d) => collect(d, "movie")).catch(() => {}));
    }
    if (wantSeries && tIds) {
      tasks.push(tmdbGet("/discover/tv", { sort_by: "popularity.desc", page: 1, with_genres: String(tIds), "vote_count.gte": "20" }).then((d) => collect(d, "series")).catch(() => {}));
    }
  }

  await Promise.all(tasks);
  return dedupe(items, limit);
}

export async function searchCatalog(base44, args = {}) {
  const limit = Math.min(Number(args.limit) || 18, 24);
  const type = args.type === "movie" || args.type === "series" ? args.type : "any";
  const opts = { query: args.query || "", type, genre: args.genre || "", year: Number(args.year) || null, limit };

  const [local, remote] = await Promise.all([
    searchLocal(base44, { ...opts, limit: 10 }).catch(() => []),
    searchTmdb(opts).catch(() => []),
  ]);

  return dedupe([...local, ...remote], limit);
}

// Segunda tentativa com sinônimos/termos reduzidos quando a primeira não acha nada.
export function fallbackQueries(query) {
  const words = significantWords(query);
  const out = [];
  if (words.length > 1) out.push(words.join(" "));
  if (words.length) out.push(words[0]);
  return out;
}