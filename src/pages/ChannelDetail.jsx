const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Play, Radio, Calendar } from "lucide-react";

export default function ChannelDetail() {
  const { id } = useParams();
  const [channel, setChannel] = useState(null);
  const [programs, setPrograms] = useState([]);
  const [warning, setWarning] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const settings = await db.entities.SiteSettings.list("-updated_date", 1);
        setWarning(settings[0]?.player_browser_warning !== false);
      } catch (e) {}
      try {
        const c = await db.entities.Channel.get(id);
        setChannel(c);
        const p = await db.entities.Program.filter({ channel_id: id }, "start_time", 50);
        setPrograms(p);
      } catch (e) {} finally { setLoading(false); }
    })();
  }, [id]);

  if (loading) return <div className="h-[70vh] bg-secondary animate-pulse" />;
  if (!channel) return <div className="py-32 text-center text-muted-foreground">Canal não encontrado.</div>;

  return (
    <div className="px-4 sm:px-6 lg:px-10 py-6">
      <div className="mx-auto max-w-6xl">
        <Link to="/tv" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-3">
          <ArrowLeft className="w-4 h-4" /> Voltar à TV
        </Link>

        {warning && (
          <div className="mb-3 flex items-center gap-2 rounded-lg border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm text-warning">
            <Radio className="w-4 h-4 shrink-0" />
            <span>Recomendável o uso dos navegadores Opera e Edge.</span>
          </div>
        )}

        {!channel.is_authorized ? (
          <div className="aspect-video rounded-xl border border-border bg-card flex flex-col items-center justify-center text-center p-6">
            <h2 className="text-xl font-semibold">Transmissão não autorizada</h2>
            <p className="text-muted-foreground text-sm max-w-md mt-2">Apenas transmissões legalmente autorizadas pelo administrador podem ser reproduzidas.</p>
          </div>
        ) : channel.stream_url ? (
          channel.stream_url.includes(".m3u8") || channel.stream_url.includes(".mp4") ? (
            <div className="aspect-video rounded-xl overflow-hidden bg-black ring-1 ring-border">
              <iframe src={channel.stream_url} title={channel.name} className="w-full h-full" allow="autoplay; fullscreen" allowFullScreen referrerPolicy="no-referrer" />
            </div>
          ) : (
            <div className="aspect-video rounded-xl overflow-hidden bg-black ring-1 ring-border flex items-center justify-center">
              <iframe src={channel.stream_url} title={channel.name} className="w-full h-full" allow="autoplay; fullscreen" allowFullScreen referrerPolicy="no-referrer" />
            </div>
          )
        ) : (
          <div className="aspect-video rounded-xl border border-border bg-card flex flex-col items-center justify-center text-center p-6">
            <Play className="w-10 h-10 text-muted-foreground mb-3" />
            <h2 className="text-xl font-semibold">Stream indisponível</h2>
            <p className="text-muted-foreground text-sm max-w-md mt-2">A URL da transmissão ainda não foi configurada.</p>
          </div>
        )}

        <div className="mt-6 flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-secondary flex items-center justify-center overflow-hidden">
            {channel.logo_url ? <img src={channel.logo_url} alt="" className="w-full h-full object-contain" /> : <span className="font-bold text-xl">{channel.name.charAt(0)}</span>}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1 rounded-md bg-destructive px-1.5 py-0.5 text-[10px] font-semibold text-destructive-foreground"><span className="h-1 w-1 rounded-full bg-current" /> AO VIVO</span>
              <h1 className="font-heading text-2xl font-semibold tracking-[-0.02em]">{channel.name}</h1>
            </div>
            <p className="text-muted-foreground text-sm">{channel.category}</p>
          </div>
        </div>
        {channel.description && <p className="mt-3 text-muted-foreground max-w-2xl">{channel.description}</p>}

        {programs.length > 0 && (
          <div className="mt-8">
            <h2 className="text-lg font-semibold mb-3 flex items-center gap-2"><Calendar className="w-5 h-5" /> Programação</h2>
            <div className="space-y-2">
              {programs.map((p) => (
                <div key={p.id} className="flex gap-4 p-3 rounded-xl bg-card border border-border">
                  <span className="text-sm text-primary font-mono whitespace-nowrap">
                    {new Date(p.start_time).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                  <div>
                    <p className="font-medium">{p.title}</p>
                    {p.description && <p className="text-sm text-muted-foreground">{p.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}