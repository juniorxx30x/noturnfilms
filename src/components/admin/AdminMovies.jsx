const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Plus, Search, Edit, Trash2, Star, Save, X, Film as FilmIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { tmdb } from "@/lib/tmdb";
import { LIMITS, sanitizeText, sanitizeUrl, toFloatInRange, toIntInRange } from "@/lib/security";
import FileUpload from "./FileUpload";

const empty = {
  title: "", original_title: "", synopsis: "", poster_url: "", banner_url: "", logo_url: "",
  trailer_url: "", stream_url: "", servers: [], subtitle_languages: [], audio_languages: [],
  tmdb_id: "", imdb_id: "", year: "", duration_minutes: "", rating_age: "", rating_score: "",
  country: "", genres: [], cast: [], directors: [], featured: false, published: true, tags: [],
};

export default function AdminMovies() {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await db.entities.Movie.list("-updated_date", 100);
      setMovies(list);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const search = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const results = await tmdb.search(searchQuery);
      setSearchResults(results.filter((r) => r.type === "movie").slice(0, 12));
    } catch (e) {} finally { setSearching(false); }
  };

  const importFromTmdb = async (item) => {
    try {
      const detail = await tmdb.movieDetail(item.id);
      setForm({
        ...empty,
        title: detail.title || "",
        original_title: item.original_title || "",
        synopsis: detail.synopsis || "",
        poster_url: detail.poster_url || "",
        banner_url: detail.banner_url || "",
        trailer_url: detail.trailer_url || "",
        stream_url: "",
        tmdb_id: detail.tmdb_id || "",
        imdb_id: detail.imdb_id || "",
        year: detail.year || "",
        duration_minutes: detail.duration_minutes || "",
        rating_score: detail.rating_score || "",
        genres: detail.genres || [],
        cast: detail.cast || [],
        directors: detail.directors || [],
      });
      setEditing("new");
      setSearchResults([]);
      toast({ title: "Dados importados do TMDB!" });
    } catch (e) {
      toast({ title: "Erro ao importar", description: String(e.message || e) });
    }
  };

  const save = async () => {
    const title = sanitizeText(form.title, LIMITS.title);
    if (!title) { toast({ title: "Título é obrigatório" }); return; }

    const year = toIntInRange(form.year, 1888, 2100);
    const duration = toIntInRange(form.duration_minutes, 1, 600);
    const rating = toFloatInRange(form.rating_score, 0, 10);
    if (form.year !== "" && form.year !== null && year === null) { toast({ title: "Ano inválido", description: "Use um ano entre 1888 e 2100." }); return; }
    if (form.duration_minutes !== "" && form.duration_minutes !== null && duration === null) { toast({ title: "Duração inválida", description: "Use de 1 a 600 minutos." }); return; }
    if (form.rating_score !== "" && form.rating_score !== null && rating === null) { toast({ title: "Nota inválida", description: "A nota deve ficar entre 0 e 10." }); return; }

    setSaving(true);
    try {
      const payload = {
        ...form,
        title,
        original_title: sanitizeText(form.original_title, LIMITS.title),
        synopsis: sanitizeText(form.synopsis, LIMITS.long),
        country: sanitizeText(form.country, 60),
        rating_age: sanitizeText(form.rating_age, 10),
        poster_url: sanitizeUrl(form.poster_url),
        banner_url: sanitizeUrl(form.banner_url),
        logo_url: sanitizeUrl(form.logo_url),
        trailer_url: sanitizeUrl(form.trailer_url),
        stream_url: sanitizeUrl(form.stream_url),
        servers: (Array.isArray(form.servers) ? form.servers : []).map((s) => sanitizeUrl(s)).filter(Boolean).slice(0, LIMITS.list),
        genres: (Array.isArray(form.genres) ? form.genres : []).map((g) => sanitizeText(g, 40)).filter(Boolean).slice(0, LIMITS.list),
        cast: (Array.isArray(form.cast) ? form.cast : []).map((c) => sanitizeText(c, 60)).filter(Boolean).slice(0, LIMITS.list),
        directors: (Array.isArray(form.directors) ? form.directors : []).map((d) => sanitizeText(d, 60)).filter(Boolean).slice(0, LIMITS.list),
        year,
        duration_minutes: duration,
        rating_score: rating,
      };
      if (editing === "new") {
        await db.entities.Movie.create(payload);
      } else {
        await db.entities.Movie.update(editing, payload);
      }
      toast({ title: "Filme salvo!" });
      setEditing(null);
      setForm(empty);
      load();
    } catch (e) {
      toast({ title: "Erro ao salvar", description: String(e.message || e) });
    } finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!confirm("Excluir este filme?")) return;
    try {
      await db.entities.Movie.delete(id);
      load();
      toast({ title: "Filme excluído" });
    } catch (e) {}
  };

  const togglePublished = async (m) => {
    try {
      await db.entities.Movie.update(m.id, { published: !m.published });
      load();
    } catch (e) {}
  };

  const edit = (m) => {
    setForm({ ...empty, ...m });
    setEditing(m.id);
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setArr = (k, v) => setForm((f) => ({ ...f, [k]: v.split(",").map((s) => s.trim()).filter(Boolean) }));

  if (editing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{editing === "new" ? "Adicionar Filme" : "Editar Filme"}</h3>
          <button onClick={() => { setEditing(null); setForm(empty); }} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Título *</Label>
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Título original</Label>
              <Input value={form.original_title || ""} onChange={(e) => set("original_title", e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">TMDB ID</Label>
              <Input value={form.tmdb_id} onChange={(e) => set("tmdb_id", e.target.value)} placeholder="Para embed automático" />
            </div>
            <div>
              <Label className="mb-1.5 block">IMDB ID</Label>
              <Input value={form.imdb_id || ""} onChange={(e) => set("imdb_id", e.target.value)} placeholder="tt43749709" />
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block">Sinopse</Label>
            <textarea value={form.synopsis} onChange={(e) => set("synopsis", e.target.value)} rows={3} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <FileUpload label="Pôster" value={form.poster_url} onChange={(v) => set("poster_url", v)} />
            <FileUpload label="Banner" value={form.banner_url} onChange={(v) => set("banner_url", v)} />
          </div>
          <div>
            <Label className="mb-1.5 block">Trailer (URL YouTube)</Label>
            <Input value={form.trailer_url || ""} onChange={(e) => set("trailer_url", e.target.value)} placeholder="https://www.youtube.com/embed/..." />
          </div>
          <div>
            <Label className="mb-1.5 block">Link do player / stream_url</Label>
            <Input value={form.stream_url} onChange={(e) => set("stream_url", e.target.value)} placeholder="https://www.youtube.com/watch?v=... ou embed URL" />
            <p className="text-[10px] text-muted-foreground mt-1">Aceita links do YouTube, Vimeo ou URLs de embed. Se vazio, usa TMDB ID.</p>
          </div>
          <div>
            <Label className="mb-1.5 block">Servidores alternativos (vírgula)</Label>
            <Input value={Array.isArray(form.servers) ? form.servers.join(", ") : ""} onChange={(e) => setArr("servers", e.target.value)} placeholder="https://servidor1.com/..., https://servidor2.com/..." />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <Label className="mb-1.5 block">Ano</Label>
              <Input type="number" value={form.year} onChange={(e) => set("year", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Duração (min)</Label>
              <Input type="number" value={form.duration_minutes} onChange={(e) => set("duration_minutes", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Nota</Label>
              <Input type="number" step="0.1" value={form.rating_score} onChange={(e) => set("rating_score", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Classificação</Label>
              <Input value={form.rating_age || ""} onChange={(e) => set("rating_age", e.target.value)} placeholder="L, 10, 12, 14, 16, 18" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Gêneros (vírgula)</Label>
              <Input value={Array.isArray(form.genres) ? form.genres.join(", ") : ""} onChange={(e) => setArr("genres", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">País</Label>
              <Input value={form.country || ""} onChange={(e) => set("country", e.target.value)} placeholder="Brasil, EUA..." />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Elenco (vírgula)</Label>
              <Input value={Array.isArray(form.cast) ? form.cast.join(", ") : ""} onChange={(e) => setArr("cast", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Diretores (vírgula)</Label>
              <Input value={Array.isArray(form.directors) ? form.directors.join(", ") : ""} onChange={(e) => setArr("directors", e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Idiomas de áudio (vírgula)</Label>
              <Input value={Array.isArray(form.audio_languages) ? form.audio_languages.join(", ") : ""} onChange={(e) => setArr("audio_languages", e.target.value)} placeholder="Português, Inglês..." />
            </div>
            <div>
              <Label className="mb-1.5 block">Legendas (vírgula)</Label>
              <Input value={Array.isArray(form.subtitle_languages) ? form.subtitle_languages.join(", ") : ""} onChange={(e) => setArr("subtitle_languages", e.target.value)} placeholder="Português, Inglês..." />
            </div>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} className="w-4 h-4" />
              <span className="text-sm">Em destaque na home</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.published} onChange={(e) => set("published", e.target.checked)} className="w-4 h-4" />
              <span className="text-sm">Publicado</span>
            </label>
          </div>
          <Button onClick={save} disabled={saving} className="bg-primary">
            {saving ? "Salvando..." : <><Save className="w-4 h-4 mr-2" /> Salvar</>}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-4">
        <div className="flex gap-2 mb-3">
          <Input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && search()} placeholder="Buscar no TMDB para importar..." />
          <Button onClick={search} disabled={searching} variant="secondary"><Search className="w-4 h-4 mr-2" /> {searching ? "Buscando..." : "Buscar"}</Button>
        </div>
        {searchResults.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {searchResults.map((r) => (
              <button key={r.id} onClick={() => importFromTmdb(r)} className="group text-left rounded-lg overflow-hidden ring-1 ring-border hover:ring-primary transition-all">
                {r.poster_url ? <img src={r.poster_url} alt={r.title} className="w-full aspect-[2/3] object-cover" /> : <div className="w-full aspect-[2/3] bg-secondary flex items-center justify-center text-xs text-muted-foreground p-2 text-center">{r.title}</div>}
                <div className="p-2"><p className="text-xs font-medium truncate">{r.title}</p><p className="text-[10px] text-muted-foreground">{r.year || ""}</p></div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Filmes cadastrados ({movies.length})</h3>
        <Button onClick={() => { setForm(empty); setEditing("new"); }} className="bg-primary"><Plus className="w-4 h-4 mr-2" /> Adicionar</Button>
      </div>

      {loading ? (
        <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>
      ) : movies.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground"><FilmIcon className="w-10 h-10 mx-auto mb-3 opacity-50" /><p>Nenhum filme cadastrado. Use a busca do TMDB ou adicione manualmente.</p></div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {movies.map((m) => (
            <div key={m.id} className="rounded-xl border border-border bg-card p-3 flex gap-3">
              {m.poster_url ? <img src={m.poster_url} alt={m.title} className="w-14 h-20 rounded object-cover shrink-0" /> : <div className="w-14 h-20 rounded bg-secondary shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{m.title}</p>
                <p className="text-xs text-muted-foreground">{m.year || ""} {m.duration_minutes ? `• ${m.duration_minutes}min` : ""}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  {m.rating_score ? <p className="flex items-center gap-1 text-xs font-medium"><Star className="w-3 h-3 text-primary" fill="currentColor" /> {Number(m.rating_score).toFixed(1)}</p> : null}
                  <span className={`rounded px-1.5 py-0.5 text-[10px] ${m.published ? "bg-success/15 text-success" : "bg-secondary text-muted-foreground"}`}>{m.published ? "Publicado" : "Rascunho"}</span>
                </div>
                <div className="flex gap-1.5 mt-2">
                  <button onClick={() => edit(m)} className="p-1.5 rounded bg-secondary hover:bg-secondary/80"><Edit className="w-3.5 h-3.5" /></button>
                  <button onClick={() => togglePublished(m)} className="p-1.5 rounded bg-secondary hover:bg-secondary/80 text-xs">{m.published ? "Ocultar" : "Publicar"}</button>
                  <button onClick={() => remove(m.id)} className="p-1.5 rounded bg-secondary hover:bg-destructive/20 hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}