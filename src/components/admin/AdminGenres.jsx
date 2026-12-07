const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Plus, Edit, Trash2, Save, X, Tag } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

export default function AdminGenres() {
  const [genres, setGenres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", slug: "", icon: "" });

  const load = async () => {
    setLoading(true);
    try {
      const list = await db.entities.Genre.list("name", 100);
      setGenres(list);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name) { toast({ title: "Nome é obrigatório" }); return; }
    try {
      const payload = { ...form, slug: form.slug || form.name.toLowerCase().replace(/\s+/g, "-") };
      if (editing === "new") {
        await db.entities.Genre.create(payload);
      } else {
        await db.entities.Genre.update(editing, payload);
      }
      toast({ title: "Gênero salvo!" });
      setEditing(null);
      setForm({ name: "", slug: "", icon: "" });
      load();
    } catch (e) {
      toast({ title: "Erro ao salvar", description: String(e.message || e) });
    }
  };

  const remove = async (id) => {
    if (!confirm("Excluir este gênero?")) return;
    try {
      await db.entities.Genre.delete(id);
      load();
      toast({ title: "Gênero excluído" });
    } catch (e) {}
  };

  const edit = (g) => {
    setForm({ name: g.name || "", slug: g.slug || "", icon: g.icon || "" });
    setEditing(g.id);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Gêneros e Categorias ({genres.length})</h3>
        <Button onClick={() => { setForm({ name: "", slug: "", icon: "" }); setEditing("new"); }} className="bg-primary">
          <Plus className="w-4 h-4 mr-2" /> Adicionar
        </Button>
      </div>

      {editing && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-medium">{editing === "new" ? "Novo Gênero" : "Editar Gênero"}</h4>
            <button onClick={() => setEditing(null)} className="text-muted-foreground hover:text-foreground"><X className="w-5 h-5" /></button>
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label className="mb-1.5 block">Nome *</Label>
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div>
              <Label className="mb-1.5 block">Slug</Label>
              <Input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="auto-gerado" />
            </div>
            <div>
              <Label className="mb-1.5 block">Ícone (emoji)</Label>
              <Input value={form.icon} onChange={(e) => setForm({ ...form, icon: e.target.value })} placeholder="🎬" />
            </div>
          </div>
          <Button onClick={save} className="bg-primary"><Save className="w-4 h-4 mr-2" /> Salvar</Button>
        </div>
      )}

      {loading ? (
        <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>
      ) : genres.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          <Tag className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Nenhum gênero cadastrado.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {genres.map((g) => (
            <div key={g.id} className="rounded-xl border border-border bg-card p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                {g.icon && <span className="text-xl">{g.icon}</span>}
                <div>
                  <p className="font-medium text-sm">{g.name}</p>
                  {g.slug && <p className="text-xs text-muted-foreground">/{g.slug}</p>}
                </div>
              </div>
              <div className="flex gap-1.5">
                <button onClick={() => edit(g)} className="p-1.5 rounded bg-secondary hover:bg-secondary/80"><Edit className="w-3.5 h-3.5" /></button>
                <button onClick={() => remove(g.id)} className="p-1.5 rounded bg-secondary hover:bg-destructive/20 hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}