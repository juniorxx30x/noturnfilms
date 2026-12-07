const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Plus, Search, Edit, Trash2, Star, Save, X, Tv as TvIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { tmdb } from "@/lib/tmdb";
import FileUpload from "./FileUpload";

const empty = {
  title: "", synopsis: "", poster_url: "", banner_url: "", stream_url: "",
  tmdb_id: "", year: "", end_year: "", rating_score: "",
  genres: [], creators: [], seasons_count: 1, featured: false, published: true, tags: [],
};

export default function AdminSeries() {
  const [series, setSeries] = useState([]);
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
      const list = await db.entities.Series.list("-updated_date", 50);
      setSeries(list);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const search = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const results = await tmdb.search(searchQuery);
      setSearchResults(results.filter((r) => r.type === "series").slice(0, 12));
    } catch (e) {} finally { setSearching(false); }
  };

  const importFromTmdb = async (item) => {
    try {
      const detail = await tmdb.seriesDetail(item.id);
      setForm({
        title: detail.title || "",
        synopsis: detail.synopsis || "",
        poster_url: detail.poster_url || "",
        banner_url: detail.banner_url || "",
        stream_url: "",
        tmdb_id: detail.tmdb_id || "",
        year: detail.year || "",
        end_year: detail.end_year || "",
        rating_score: detail.rating_score || "",
        genres: detail.genres || [],
        creators: detail.creators || [],
        seasons_count: detail.seasons_count || 1,
        featured: false,
        published: true,
        tags: [],
      });
      setEditing("new");
      setSearchResults([]);
      toast({ title: "Dados importados do TMDB!" });
    } catch (e) {
      toast({ title: "Erro ao importar", description: String(e.message || e) });
    }
  };

  const save = async () => {
    if (!form.title) { toast({ title: "Título é obrigatório" }); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        year: form.year ? Number(form.year) : null,
        end_year: form.end_year ? Number(form.end_year) : null,
        rating_score: form.rating_score ? Number(form.rating_score) : null,
        seasons_count: form.seasons_count ? Number(form.seasons_count) : 1,
      };
      if (editing === "new") {
        await db.entities.Series.create(payload);
      } else {
        await db.entities.Series.update(editing, payload);
      }
      toast({ title: "Série salva!" });
      setEditing(null);
      setForm(empty);
      load();
    } catch (e) {
      toast({ title: "Erro ao salvar", description: String(e.message || e) });
    } finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!confirm("Excluir esta série?")) return;
    try {
      await db.entities.Series.delete(id);
      load();
      toast({ title: "Série excluída" });
    } catch (e) {}
  };

  const edit = (s) => {
    setForm({ ...empty, ...s });
    setEditing(s.id);
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  if (editing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{editing === "new" ? "Adicionar Série" : "Editar Série"}</h3>
          <button onClick={() => { setEditing(null); setForm(empty); }} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Título *</Label>
              <Input value={form.title} onChange={(e) => set("title", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">TMDB ID</Label>
              <Input value={form.tmdb_id} onChange={(e) => set("tmdb_id", e.target.value)} placeholder="Para embed automático" />
            </div>
          </div>
          <div>
            <Label className="mb-1.5 block">Sinopse</Label>
            <textarea
              value={form.synopsis}
              onChange={(e) => set("synopsis", e.target.value)}
              rows={3}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <FileUpload label="Pôster" value={form.poster_url} onChange={(v) => set("poster_url", v)} />
            <FileUpload label="Banner" value={form.banner_url} onChange={(v) => set("banner_url", v)} />
          </div>
          <div>
            <Label className="mb-1.5 block">Link do player / stream_url</Label>
            <Input value={form.stream_url} onChange={(e) => set("stream_url", e.target.value)} placeholder="https://... ou deixe vazio para usar TMDB ID" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <Label className="mb-1.5 block">Ano início</Label>
              <Input type="number" value={form.year} onChange={(e) => set("year", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Ano fim</Label>
              <Input type="number" value={form.end_year} onChange={(e) => set("end_year", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Nota</Label>
              <Input type="number" step="0.1" value={form.rating_score} onChange={(e) => set("rating_score", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Nº temporadas</Label>
              <Input type="number" value={form.seasons_count} onChange={(e) => set("seasons_count", e.target.value)} />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Gêneros (vírgula)</Label>
              <Input
                value={Array.isArray(form.genres) ? form.genres.join(", ") : form.genres || ""}
                onChange={(e) => set("genres", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
              />
            </div>
            <div>
              <Label className="mb-1.5 block">Criadores (vírgula)</Label>
              <Input
                value={Array.isArray(form.creators) ? form.creators.join(", ") : form.creators || ""}
                onChange={(e) => set("creators", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
              />
            </div>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} className="w-4 h-4" />
              <span className="text-sm">Em destaque</span>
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
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="Buscar séries no TMDB para importar..."
          />
          <Button onClick={search} disabled={searching} variant="secondary">
            <Search className="w-4 h-4 mr-2" /> {searching ? "Buscando..." : "Buscar"}
          </Button>
        </div>
        {searchResults.length > 0 && (
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-6 gap-3">
            {searchResults.map((r) => (
              <button
                key={r.id}
                onClick={() => importFromTmdb(r)}
                className="group text-left rounded-lg overflow-hidden ring-1 ring-border hover:ring-primary transition-all"
              >
                {r.poster_url ? (
                  <img src={r.poster_url} alt={r.title} className="w-full aspect-[2/3] object-cover" />
                ) : (
                  <div className="w-full aspect-[2/3] bg-secondary flex items-center justify-center text-xs text-muted-foreground p-2 text-center">{r.title}</div>
                )}
                <div className="p-2">
                  <p className="text-xs font-medium truncate">{r.title}</p>
                  <p className="text-[10px] text-muted-foreground">{r.year || ""}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Séries cadastradas ({series.length})</h3>
        <Button onClick={() => { setForm(empty); setEditing("new"); }} className="bg-primary">
          <Plus className="w-4 h-4 mr-2" /> Adicionar
        </Button>
      </div>

      {loading ? (
        <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>
      ) : series.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          <TvIcon className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Nenhuma série cadastrada. Use a busca do TMDB ou adicione manualmente.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {series.map((s) => (
            <div key={s.id} className="rounded-xl border border-border bg-card p-3 flex gap-3">
              {s.poster_url ? (
                <img src={s.poster_url} alt={s.title} className="w-14 h-20 rounded object-cover shrink-0" />
              ) : (
                <div className="w-14 h-20 rounded bg-secondary shrink-0" />
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{s.title}</p>
                <p className="text-xs text-muted-foreground">{s.year || ""} {s.seasons_count ? `• ${s.seasons_count} temp` : ""}</p>
                {s.rating_score ? <p className="text-xs text-primary flex items-center gap-1 mt-0.5"><Star className="w-3 h-3" fill="currentColor" /> {Number(s.rating_score).toFixed(1)}</p> : null}
                <div className="flex gap-1.5 mt-2">
                  <button onClick={() => edit(s)} className="p-1.5 rounded bg-secondary hover:bg-secondary/80"><Edit className="w-3.5 h-3.5" /></button>
                  <button onClick={() => remove(s.id)} className="p-1.5 rounded bg-secondary hover:bg-destructive/20 hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}