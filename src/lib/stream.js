// Convert various video URLs to embeddable iframe URLs
export function toEmbedStream(url) {
  if (!url) return null;
  const str = String(url).trim();
  // YouTube watch / share / embed / shorts
  const ytMatch = str.match(/(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/);
  if (ytMatch) return `https://www.youtube.com/embed/${ytMatch[1]}?autoplay=1`;
  // Vimeo
  const vimeoMatch = str.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  return str;
}

export function isLocalId(id) {
  return String(id || "").startsWith("local_");
}

export function parseLocalId(id) {
  return String(id || "").replace(/^local_/, "");
}

export function mapLocalMovie(m) {
  return { ...m, id: m.tmdb_id || `local_${m.id}`, type: "movie" };
}

export function mapLocalSeries(s) {
  return { ...s, id: s.tmdb_id || `local_${s.id}`, type: "series" };
}