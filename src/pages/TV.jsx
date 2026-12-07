const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Play, Radio } from "lucide-react";

export default function TV() {
  const [channels, setChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("Todos");

  useEffect(() => {
    (async () => {
      try {
        const list = await db.entities.Channel.list("order", 100);
        setChannels(list);
      } catch (e) {} finally { setLoading(false); }
    })();
  }, []);

  const categories = ["Todos", ...Array.from(new Set(channels.map((c) => c.category).filter(Boolean)))];
  const filtered = category === "Todos" ? channels : channels.filter((c) => c.category === category);

  return (
    <div className="shell py-10">
      <header className="mb-8">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-primary">
          <Radio className="w-3.5 h-3.5" /> Ao vivo
        </span>
        <h1 className="mt-2 font-heading text-3xl font-semibold tracking-display sm:text-4xl">TV</h1>
        <p className="mt-2 text-sm text-muted-foreground">{filtered.length} canais</p>
      </header>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar mb-8">
        {categories.map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            className={`whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
              category === c ? "border-primary bg-primary text-primary-foreground" : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="aspect-video bg-secondary rounded-xl animate-pulse" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          Nenhum canal disponível. <br />
          <span className="text-xs">A transmissão ao vivo exige conteúdo legalmente autorizado pelo administrador.</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {filtered.map((c) => (
            <Link key={c.id} to={`/canal/${c.id}`} className="group overflow-hidden rounded-xl border border-border bg-card card-hover">
              <div className="relative aspect-video bg-secondary flex items-center justify-center p-6">
                {c.logo_url ? (
                  <img src={c.logo_url} alt={c.name} className="max-w-full max-h-full object-contain" />
                ) : (
                  <span className="font-bold text-xl">{c.name}</span>
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="w-12 h-12 rounded-full bg-primary flex items-center justify-center">
                    <Play className="w-5 h-5 text-white ml-0.5" fill="currentColor" />
                  </span>
                </div>
                {c.status === "online" && (
                  <span className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-destructive-foreground">
                    <span className="h-1 w-1 rounded-full bg-current" /> AO VIVO
                  </span>
                )}
              </div>
              <div className="p-3">
                <p className="font-semibold truncate">{c.name}</p>
                <p className="text-xs text-muted-foreground truncate">{c.category}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}