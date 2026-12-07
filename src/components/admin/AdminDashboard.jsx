const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Film, Tv, Users, Radio, Eye, TrendingUp, Activity, BarChart3, Layers } from "lucide-react";

import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

const CHART_PRIMARY = "hsl(258 62% 58%)";
const CHART_GRID = "hsl(240 7% 16%)";
const CHART_AXIS = "hsl(240 5% 58%)";
const CHART_TOOLTIP = {
  background: "hsl(240 8% 9%)",
  border: "1px solid hsl(240 7% 16%)",
  borderRadius: "8px",
  fontSize: "12px",
};

const PANEL = "rounded-xl border border-border bg-card p-5";

export default function AdminDashboard() {
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [logs, setLogs] = useState([]);
  const [topContent, setTopContent] = useState([]);
  const [viewsData, setViewsData] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [movies, series, episodes, users, channels, logs, history, favs] = await Promise.all([
          db.entities.Movie.list("-updated_date", 1),
          db.entities.Series.list("-updated_date", 1),
          db.entities.Episode.list("-updated_date", 1),
          db.entities.User.list("-created_date", 1),
          db.entities.Channel.list("order", 1),
          db.entities.AdminLog.list("-created_date", 8),
          db.entities.WatchHistory.list("-last_watched_at", 200).catch(() => []),
          db.entities.Favorite.list("-created_date", 1).catch(() => []),
        ]);

        setStats({
          movies: movies.length,
          series: series.length,
          episodes: episodes.length,
          users: users.length,
          channels: channels.length,
          favorites: favs.length,
        });
        setLogs(logs);

        const counts = {};
        history.forEach((h) => {
          const key = h.content_title || h.content_id;
          if (key) counts[key] = (counts[key] || 0) + 1;
        });
        const top = Object.entries(counts)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 6)
          .map(([name, views]) => ({ name: name.length > 16 ? name.slice(0, 16) + "…" : name, views }));
        setTopContent(top);

        const days = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dayStr = d.toLocaleDateString("pt-BR", { weekday: "short" });
          const count = history.filter((h) => {
            const hd = new Date(h.last_watched_at || h.created_date);
            return hd.toDateString() === d.toDateString();
          }).length;
          days.push({ day: dayStr, views: count });
        }
        setViewsData(days);
      } catch (e) {} finally { setLoading(false); }
    })();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-24 animate-pulse rounded-xl border border-border bg-card" />
        ))}
      </div>
    );
  }

  const cards = [
    { label: "Filmes", value: stats.movies, icon: Film },
    { label: "Séries", value: stats.series, icon: Tv },
    { label: "Episódios", value: stats.episodes, icon: Layers },
    { label: "Canais TV", value: stats.channels, icon: Radio },
    { label: "Usuários", value: stats.users, icon: Users },
    { label: "Favoritos", value: stats.favorites, icon: Eye },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-border bg-card p-4 transition-colors hover:border-foreground/20">
            <c.icon className="mb-3 h-4 w-4 text-primary" />
            <p className="font-heading text-2xl font-semibold tabular-nums leading-none">{c.value}</p>
            <p className="mt-1.5 text-[11px] uppercase tracking-[0.08em] text-muted-foreground">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className={PANEL}>
          <h3 className="mb-4 flex items-center gap-2 font-heading text-sm font-semibold">
            <TrendingUp className="h-4 w-4 text-primary" /> Visualizações (7 dias)
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={viewsData}>
              <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} vertical={false} />
              <XAxis dataKey="day" stroke={CHART_AXIS} fontSize={11} tickLine={false} axisLine={false} />
              <YAxis stroke={CHART_AXIS} fontSize={11} tickLine={false} axisLine={false} width={28} />
              <Tooltip contentStyle={CHART_TOOLTIP} cursor={{ stroke: CHART_GRID }} />
              <Line type="monotone" dataKey="views" stroke={CHART_PRIMARY} strokeWidth={2} dot={false} activeDot={{ r: 4, fill: CHART_PRIMARY }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className={PANEL}>
          <h3 className="mb-4 flex items-center gap-2 font-heading text-sm font-semibold">
            <BarChart3 className="h-4 w-4 text-primary" /> Mais assistidos
          </h3>
          {topContent.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={topContent} layout="vertical" margin={{ left: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={CHART_GRID} horizontal={false} />
                <XAxis type="number" stroke={CHART_AXIS} fontSize={11} tickLine={false} axisLine={false} />
                <YAxis type="category" dataKey="name" stroke={CHART_AXIS} fontSize={11} tickLine={false} axisLine={false} width={96} />
                <Tooltip contentStyle={CHART_TOOLTIP} cursor={{ fill: "hsl(240 7% 12%)" }} />
                <Bar dataKey="views" fill={CHART_PRIMARY} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex h-[220px] items-center justify-center text-sm text-muted-foreground">Sem dados de visualização ainda</div>
          )}
        </div>
      </div>

      {logs.length > 0 && (
        <div className={PANEL}>
          <h3 className="mb-1 flex items-center gap-2 font-heading text-sm font-semibold">
            <Activity className="h-4 w-4 text-primary" /> Atividade recente
          </h3>
          <div className="divide-y divide-border">
            {logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="min-w-0 truncate">
                  <span className="font-medium">{l.action}</span>
                  {l.entity_type && <span className="text-muted-foreground"> · {l.entity_type}</span>}
                </span>
                <span className="shrink-0 text-xs text-muted-foreground">{l.admin_email}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}