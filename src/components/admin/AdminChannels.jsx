const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Plus, Edit, Trash2, Save, X, Radio, ShieldCheck } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import FileUpload from "./FileUpload";

const empty = {
  name: "", logo_url: "", category: "", description: "",
  stream_url: "", status: "online", is_authorized: false, order: 0,
};

export default function AdminChannels() {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(empty);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await db.entities.Channel.list("order", 50);
      setChannels(list);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name) { toast({ title: "Nome é obrigatório" }); return; }
    setSaving(true);
    try {
      const payload = { ...form, order: Number(form.order) || 0 };
      if (editing === "new") {
        await db.entities.Channel.create(payload);
      } else {
        await db.entities.Channel.update(editing, payload);
      }
      toast({ title: "Canal salvo!" });
      setEditing(null);
      setForm(empty);
      load();
    } catch (e) {
      toast({ title: "Erro ao salvar", description: String(e.message || e) });
    } finally { setSaving(false); }
  };

  const remove = async (id) => {
    if (!confirm("Excluir este canal?")) return;
    try {
      await db.entities.Channel.delete(id);
      load();
      toast({ title: "Canal excluído" });
    } catch (e) {}
  };

  const edit = (c) => {
    setForm({ ...empty, ...c });
    setEditing(c.id);
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  if (editing) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">{editing === "new" ? "Adicionar Canal" : "Editar Canal"}</h3>
          <button onClick={() => { setEditing(null); setForm(empty); }} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <Label className="mb-1.5 block">Nome *</Label>
              <Input value={form.name} onChange={(e) => set("name", e.target.value)} />
            </div>
            <div>
              <Label className="mb-1.5 block">Categoria</Label>
              <Input value={form.category} onChange={(e) => set("category", e.target.value)} placeholder="Notícias, Esportes, Filmes..." />
            </div>
          </div>
          <FileUpload label="Logo do canal" value={form.logo_url} onChange={(v) => set("logo_url", v)} />
          <div>
            <Label className="mb-1.5 block">Descrição</Label>
            <textarea
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              rows={2}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            />
          </div>
          <div>
            <Label className="mb-1.5 block">URL do stream</Label>
            <Input value={form.stream_url} onChange={(e) => set("stream_url", e.target.value)} placeholder="https://...m3u8 ou embed" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <Label className="mb-1.5 block">Status</Label>
              <select
                value={form.status}
                onChange={(e) => set("status", e.target.value)}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
              >
                <option value="online">Online</option>
                <option value="offline">Offline</option>
                <option value="maintenance">Manutenção</option>
              </select>
            </div>
            <div>
              <Label className="mb-1.5 block">Ordem</Label>
              <Input type="number" value={form.order} onChange={(e) => set("order", e.target.value)} />
            </div>
            <label className="flex items-end gap-2 cursor-pointer pb-2">
              <input type="checkbox" checked={form.is_authorized} onChange={(e) => set("is_authorized", e.target.checked)} className="w-4 h-4" />
              <span className="text-sm">Autorizado</span>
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
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Canais cadastrados ({channels.length})</h3>
        <Button onClick={() => { setForm(empty); setEditing("new"); }} className="bg-primary">
          <Plus className="w-4 h-4 mr-2" /> Adicionar
        </Button>
      </div>

      {loading ? (
        <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>
      ) : channels.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-muted-foreground">
          <Radio className="w-10 h-10 mx-auto mb-3 opacity-50" />
          <p>Nenhum canal cadastrado.</p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {channels.map((c) => (
            <div key={c.id} className="rounded-xl border border-border bg-card p-3 flex gap-3">
              {c.logo_url ? (
                <img src={c.logo_url} alt={c.name} className="w-14 h-14 rounded object-contain bg-secondary shrink-0" />
              ) : (
                <div className="w-14 h-14 rounded bg-secondary shrink-0 flex items-center justify-center"><Radio className="w-5 h-5 text-muted-foreground" /></div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{c.name}</p>
                <p className="text-xs text-muted-foreground truncate">{c.category || "Sem categoria"}</p>
                <div className="flex items-center gap-2 mt-1">
                  <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${c.status === "online" ? "bg-success/15 text-success" : "bg-warning/15 text-warning"}`}>{c.status}</span>
                  {c.is_authorized && <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/20 text-primary flex items-center gap-0.5"><ShieldCheck className="w-2.5 h-2.5" /> Autorizado</span>}
                </div>
                <div className="flex gap-1.5 mt-2">
                  <button onClick={() => edit(c)} className="p-1.5 rounded bg-secondary hover:bg-secondary/80"><Edit className="w-3.5 h-3.5" /></button>
                  <button onClick={() => remove(c.id)} className="p-1.5 rounded bg-secondary hover:bg-destructive/20 hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}