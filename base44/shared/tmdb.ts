// Autenticação do TMDB — exclusivamente por secrets do backend.
// Nenhum token fica no código nem é enviado ao navegador.

import { secrets } from "base44:runtime";

const BASE = "https://api.themoviedb.org/3";
export const IMG = "https://image.tmdb.org/t/p";

// Segredos aceitos, em ordem de preferência. O primeiro que autenticar fica em cache.
// JWT_TOKEN (Read Access Token v4) usa Authorization: Bearer; TMDB_TOKEN (API Key v3) usa api_key.
const SECRET_NAMES = ["JWT_TOKEN", "TMDB_TOKEN"];

function sanitize(value) {
  return String(value || "")
    .replace(/\s+/g, "")          // remove espaços, tabs e quebras de linha
    .replace(/^["'`]+|["'`]+$/g, "") // remove aspas acidentais
    .replace(/^Bearer/i, "")      // remove prefixo duplicado
    .trim();
}

function readSecret(name) {
  try {
    const v = secrets.get(name);
    if (v && String(v).trim()) return sanitize(v);
  } catch {
    /* runtime antigo */
  }
  try {
    const v = Deno.env.get(name);
    if (v && String(v).trim()) return sanitize(v);
  } catch {
    /* sem Deno.env */
  }
  return "";
}

export function tokenFormat(token) {
  if (/^[0-9a-f]{32}$/i.test(token)) return "v3_key";
  if (/^ey[A-Za-z0-9_-]+\./.test(token)) return "v4_jwt";
  return "unknown";
}

export function tokenCandidates() {
  const seen = new Set();
  const out = [];
  for (const name of SECRET_NAMES) {
    const value = readSecret(name);
    if (!value || seen.has(value)) continue;
    seen.add(value);
    out.push({ name, value, format: tokenFormat(value) });
  }
  return out;
}

function makeError(kind, status, message) {
  const err = new Error(message);
  err.kind = kind;
  err.status = status;
  return err;
}

export function classifyStatus(status) {
  if (status === 401 || status === 403) return "unauthorized";
  if (status === 429) return "rate_limited";
  if (status === 404) return "not_found";
  if (status >= 500) return "unavailable";
  return "bad_request";
}

async function send(path, params, token) {
  const url = new URL(BASE + path);
  url.searchParams.set("language", "pt-BR");
  for (const [k, v] of Object.entries(params || {})) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const headers = { accept: "application/json" };
  if (tokenFormat(token) === "v3_key") {
    url.searchParams.set("api_key", token);
  } else {
    headers.Authorization = `Bearer ${token}`;
  }
  return fetch(url.toString(), { headers, signal: AbortSignal.timeout(12000) });
}

// Mensagem devolvida pelo TMDB (nunca contém o token).
async function readDetail(res) {
  try {
    const body = await res.json();
    return String(body?.status_message || "").slice(0, 140);
  } catch {
    return "";
  }
}

let working = null;

export async function tmdbGet(path, params = {}) {
  const all = tokenCandidates();
  const ordered = working
    ? [working, ...all.filter((c) => c.value !== working.value)]
    : all;

  if (!ordered.length) throw makeError("missing_token", 0, "TMDB_TOKEN não configurado nos segredos");

  let last = null;
  for (const candidate of ordered) {
    let res;
    try {
      res = await send(path, params, candidate.value);
    } catch {
      last = makeError("unavailable", 0, "Falha de rede ao consultar o TMDB");
      continue;
    }
    if (res.ok) {
      working = candidate;
      return res.json();
    }
    const kind = classifyStatus(res.status);
    const detail = await readDetail(res);
    last = makeError(kind, res.status, detail || `TMDB ${res.status}`);
    // Só faz sentido tentar outro segredo quando o problema é credencial.
    if (kind !== "unauthorized") break;
  }
  throw last;
}

// Teste real de autenticação contra um endpoint simples do TMDB.
export async function tmdbAuthCheck() {
  const candidates = tokenCandidates();
  const results = [];
  for (const candidate of candidates) {
    const entry = {
      secret: candidate.name,
      format: candidate.format,
      length: candidate.value.length,
      ok: false,
      status: 0,
      kind: "",
      detail: "",
    };
    try {
      const res = await send("/configuration", {}, candidate.value);
      entry.status = res.status;
      entry.ok = res.ok;
      entry.kind = res.ok ? "ok" : classifyStatus(res.status);
      if (!res.ok) entry.detail = await readDetail(res);
      if (res.ok) working = candidate;
    } catch {
      entry.kind = "unavailable";
      entry.detail = "Falha de rede ao falar com o TMDB";
    }
    results.push(entry);
  }
  return {
    configured: candidates.length,
    authenticated: results.find((r) => r.ok)?.secret || null,
    results,
  };
}

export const MOVIE_GENRES = {
  acao: 28,
  aventura: 12,
  animacao: 16,
  comedia: 35,
  crime: 80,
  documentario: 99,
  drama: 18,
  familia: 10751,
  fantasia: 14,
  terror: 27,
  misterio: 9648,
  romance: 10749,
  ficcao: 878,
  suspense: 53,
  guerra: 10752,
  faroeste: 37,
};

export const TV_GENRES = {
  acao: 10759,
  animacao: 16,
  comedia: 35,
  crime: 80,
  documentario: 99,
  drama: 18,
  familia: 10751,
  misterio: 9648,
  ficcao: 10765,
  novela: 10766,
  faroeste: 37,
};

export const MOVIE_GENRE_NAMES = {
  28: "Ação", 12: "Aventura", 16: "Animação", 35: "Comédia", 80: "Crime",
  99: "Documentário", 18: "Drama", 10751: "Família", 14: "Fantasia", 27: "Terror",
  9648: "Mistério", 10749: "Romance", 878: "Ficção científica", 53: "Suspense",
  10752: "Guerra", 37: "Faroeste",
};

export const TV_GENRE_NAMES = {
  10759: "Ação e aventura", 16: "Animação", 35: "Comédia", 80: "Crime",
  99: "Documentário", 18: "Drama", 10751: "Família", 9648: "Mistério",
  10765: "Ficção e fantasia", 10766: "Novela", 37: "Faroeste",
};

const ALIASES = {
  acao: "acao", "ação": "acao", action: "acao", aventura: "aventura", adventure: "aventura",
  animacao: "animacao", "animação": "animacao", anime: "animacao",
  comedia: "comedia", "comédia": "comedia", comedy: "comedia", humor: "comedia",
  crime: "crime", policial: "crime", documentario: "documentario", "documentário": "documentario",
  drama: "drama", familia: "familia", "família": "familia", fantasia: "fantasia", fantasy: "fantasia",
  terror: "terror", horror: "terror", misterio: "misterio", "mistério": "misterio",
  romance: "romance", romantico: "romance", "romântico": "romance",
  ficcao: "ficcao", "ficção": "ficcao", "ficcao cientifica": "ficcao", "ficção científica": "ficcao",
  "sci-fi": "ficcao", scifi: "ficcao", suspense: "suspense", thriller: "suspense",
  guerra: "guerra", faroeste: "faroeste", novela: "novela",
};

export function normalizeGenreKey(name) {
  const key = String(name || "").trim().toLowerCase();
  return ALIASES[key] || ALIASES[key.normalize("NFD").replace(/[\u0300-\u036f]/g, "")] || null;
}