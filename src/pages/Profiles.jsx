import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Pencil, Trash2, X, Check } from "lucide-react";
import { useProfile, AVATAR_COLORS } from "@/lib/ProfileContext";

import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { tmdb } from "@/lib/tmdb";
import Logo from "@/components/streaming/Logo";

export default function Profiles() {
  const { profiles, activeProfile, selectProfile, createProfile, updateProfile, deleteProfile, loading } = useProfile();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [manage, setManage] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: "", avatar_url: "", color: AVATAR_COLORS[0], is_kids: false });
  const [avatarOptions, setAvatarOptions] = useState([]);

  useEffect(() => {
    tmdb.popularMovies()
      .then((movies) => {
        const posters = movies.map((m) => m.poster_url).filter(Boolean);
        setAvatarOptions(posters);
      })
      .catch(() => {});
  }, []);

  const openNew = () => { setForm({ name: "", avatar_url: "", color: AVATAR_COLORS[0], is_kids: false }); setEditing("new"); };
  const openEdit = (p) => { setForm({ name: p.name, avatar_url: p.avatar_url || "", color: p.color || AVATAR_COLORS[0], is_kids: !!p.is_kids }); setEditing(p); };

  const save = async () => {
    if (!form.name.trim()) return;
    if (editing === "new") {
      const created = await createProfile(form);
      selectProfile(created);
      navigate("/");
    } else {
      await updateProfile(editing.id, form);
      setEditing(null);
    }
  };

  const remove = async (p) => {
    if (!confirm(`Excluir o perfil "${p.name}"?`)) return;
    await deleteProfile(p.id);
  };

  const pick = (p) => {
    selectProfile(p);
    navigate("/");
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-3xl">
        <div className="text-center mb-10">
          <Logo size="lg" className="justify-center mb-6" />
          <h1 className="font-heading text-3xl font-semibold tracking-display sm:text-4xl">Quem está assistindo?</h1>
          <p className="text-muted-foreground mt-2">{profiles.length > 0 ? "Escolha um perfil para continuar." : "Crie seu primeiro perfil."}</p>
        </div>

        {loading ? (
          <div className="flex justify-center gap-6 flex-wrap">
            {Array.from({ length: 3 }).map((_, i) => <div key={i} className="w-28 h-28 rounded-2xl bg-secondary animate-pulse" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 justify-items-center">
            {profiles.map((p) => (
              <div key={p.id} className="text-center group">
                <button onClick={() => (manage ? openEdit(p) : pick(p))} className="relative block">
                  <span
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl flex items-center justify-center text-3xl font-bold text-white overflow-hidden ring-2 ring-transparent group-hover:ring-primary transition-all"
                    style={{ background: p.color || "#a855f7" }}
                  >
                    {p.avatar_url ? <img src={p.avatar_url} alt="" className="w-full h-full object-cover" /> : p.name?.charAt(0).toUpperCase()}
                  </span>
                  {manage && (
                    <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-secondary border border-border flex items-center justify-center">
                      <Pencil className="w-3.5 h-3.5" />
                    </span>
                  )}
                </button>
                <p className="mt-2 text-sm font-medium truncate max-w-[7rem]">{p.name}</p>
                {p.is_kids && <span className="text-[10px] text-muted-foreground">Infantil</span>}
                {manage && (
                  <button onClick={() => remove(p)} className="text-xs text-destructive hover:underline mt-1 inline-flex items-center gap-1">
                    <Trash2 className="w-3 h-3" /> Excluir
                  </button>
                )}
              </div>
            ))}

            {profiles.length < 6 && (
              <button onClick={openNew} className="text-center group">
                <span className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-2 border-dashed border-border flex items-center justify-center group-hover:border-primary group-hover:text-primary transition-colors">
                  <Plus className="w-10 h-10" />
                </span>
                <p className="mt-2 text-sm text-muted-foreground group-hover:text-foreground">Adicionar</p>
              </button>
            )}
          </div>
        )}

        <div className="text-center mt-10">
          <Button variant="outline" onClick={() => setManage((m) => !m)}>
            {manage ? "Concluir" : "Gerenciar perfis"}
          </Button>
        </div>
      </div>

      {editing && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-background/85 p-4 animate-fade-in" onClick={() => setEditing(null)}>
          <div className="w-full max-w-lg rounded-xl border border-border bg-card p-6 shadow-pop" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-xl font-semibold font-heading">{editing === "new" ? "Novo perfil" : "Editar perfil"}</h2>
              <button onClick={() => setEditing(null)} className="p-1.5 rounded-lg hover:bg-secondary transition-colors"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-5">
              <div>
                <Label className="mb-1.5 block">Nome</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: João" autoFocus className="h-11" />
              </div>
              <div>
                <Label className="mb-2 block">Avatar — Capas de filmes</Label>
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-2 max-h-44 overflow-y-auto p-1 -m-1">
                  {avatarOptions.length === 0 ? (
                    <p className="text-xs text-muted-foreground col-span-full py-4 text-center">Carregando capas…</p>
                  ) : (
                    avatarOptions.map((url, i) => (
                      <button
                        key={i}
                        onClick={() => setForm({ ...form, avatar_url: url })}
                        className={`aspect-[2/3] rounded-lg overflow-hidden ring-2 transition-all ${form.avatar_url === url ? "ring-primary scale-105" : "ring-transparent hover:ring-border"}`}
                      >
                        <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" />
                      </button>
                    ))
                  )}
                </div>
              </div>
              <div>
                <Label className="mb-2 block">Cor</Label>
                <div className="flex gap-2.5 flex-wrap">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      onClick={() => setForm({ ...form, color: c })}
                      className={`h-8 w-8 rounded-full ring-2 ring-offset-2 ring-offset-card transition-all ${form.color === c ? "scale-110 ring-foreground" : "ring-transparent"}`}
                      style={{ background: c }}
                    />
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2.5 text-sm cursor-pointer select-none">
                <input type="checkbox" checked={form.is_kids} onChange={(e) => setForm({ ...form, is_kids: e.target.checked })} className="accent-primary w-4 h-4 rounded" />
                Perfil infantil
              </label>
              <Button onClick={save} className="w-full h-11 font-semibold"><Check className="w-4 h-4 mr-2" /> Salvar</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}