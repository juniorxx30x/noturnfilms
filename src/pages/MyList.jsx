const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Bookmark, Trash2 } from "lucide-react";

import { useProfile } from "@/lib/ProfileContext";

export default function MyList() {
  const { activeProfile } = useProfile();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!activeProfile) { setLoading(false); return; }
    try {
      const favs = await db.entities.Favorite.filter({ profile_id: activeProfile.id }, "-created_date", 100);
      setItems(favs);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [activeProfile]);

  const remove = async (fav) => {
    await db.entities.Favorite.delete(fav.id);
    setItems((prev) => prev.filter((x) => x.id !== fav.id));
  };

  if (!activeProfile) {
    return <div className="px-6 py-24 text-center text-muted-foreground">Selecione um perfil para ver a sua lista.</div>;
  }

  return (
    <div className="shell py-10">
      <header className="mb-8">
        <span className="eyebrow">Sua coleção</span>
        <h1 className="mt-2 flex items-center gap-2.5 font-heading text-3xl font-semibold tracking-display sm:text-4xl">
          Minha Lista
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{items.length} títulos salvos</p>
      </header>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <div key={i} className="aspect-[2/3] bg-secondary rounded-xl animate-pulse" />)}
        </div>
      ) : items.length === 0 ? (
        <div className="text-center py-24">
          <Bookmark className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Sua lista está vazia.</p>
          <p className="text-xs text-muted-foreground mt-1">Adicione filmes e séries tocando no + nos cards.</p>
          <Link to="/filmes" className="mt-5 inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90">Explorar conteúdo</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {items.map((f) => (
            <div key={f.id} className="group relative">
              <Link to={f.content_type === "series" ? `/serie/${f.content_id}` : `/filme/${f.content_id}`} className="block">
                <div className="aspect-[2/3] overflow-hidden rounded-lg border border-border bg-secondary card-hover">
                  {f.content_poster ? <img src={f.content_poster} alt={f.content_title} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-xs p-2 text-center">{f.content_title}</div>}
                </div>
                <p className="mt-2 text-sm font-medium truncate">{f.content_title}</p>
              </Link>
              <button onClick={() => remove(f)} className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center rounded-md border border-border bg-background/85 text-foreground opacity-0 transition-colors hover:border-destructive/50 hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100" aria-label="Remover">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}