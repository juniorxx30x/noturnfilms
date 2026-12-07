import React, { useState } from "react";
import { LayoutDashboard, Film, Tv, Users, Radio, Settings, ShieldCheck, Tag, Home, Activity, Wrench, Bell, LifeBuoy } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import Forbidden from "./Forbidden";
import AdminDashboard from "@/components/admin/AdminDashboard";
import AdminAppearance from "@/components/admin/AdminAppearance";
import AdminMovies from "@/components/admin/AdminMovies";
import AdminSeries from "@/components/admin/AdminSeries";
import AdminChannels from "@/components/admin/AdminChannels";
import AdminUsers from "@/components/admin/AdminUsers";
import AdminGenres from "@/components/admin/AdminGenres";
import AdminHomeBuilder from "@/components/admin/AdminHomeBuilder";
import AdminSettings from "@/components/admin/AdminSettings";
import AdminLogs from "@/components/admin/AdminLogs";
import AdminNotifications from "@/components/admin/AdminNotifications";
import AdminSecurity from "@/components/admin/AdminSecurity";
import AdminTickets from "@/components/admin/AdminTickets";
import AdminTabs from "@/components/admin/AdminTabs";

const STAFF_ROLES = ["admin", "super_admin", "editor", "moderator", "support"];

export default function Admin() {
  const { user } = useAuth();
  const [tab, setTab] = useState("dashboard");

  if (!user || !STAFF_ROLES.includes(user.role)) return <Forbidden />;

  const tabs = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "movies", label: "Filmes", icon: Film },
    { id: "series", label: "Séries", icon: Tv },
    { id: "channels", label: "Canais TV", icon: Radio },
    { id: "genres", label: "Gêneros", icon: Tag },
    { id: "homebuilder", label: "Home Builder", icon: Home },
    { id: "users", label: "Usuários", icon: Users },
    { id: "appearance", label: "Aparência", icon: Settings },
    { id: "settings", label: "Configurações", icon: Wrench },
    { id: "logs", label: "Logs", icon: Activity },
    { id: "notifications", label: "Notificações", icon: Bell },
    { id: "security", label: "Segurança", icon: ShieldCheck },
    { id: "tickets", label: "Chamados", icon: LifeBuoy },
  ];

  return (
    <div className="shell py-10">
      <header className="mb-6 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary">
          <LayoutDashboard className="w-5 h-5 text-primary-foreground" />
        </span>
        <div>
          <h1 className="flex items-center gap-2 font-heading text-2xl font-semibold tracking-display sm:text-3xl">
            Painel Administrativo
          </h1>
          <p className="text-sm text-muted-foreground">{user.email} • {user.role}</p>
        </div>
      </header>

      <AdminTabs tabs={tabs} active={tab} onChange={setTab} />

      {tab === "dashboard" && <AdminDashboard />}
      {tab === "movies" && <AdminMovies />}
      {tab === "series" && <AdminSeries />}
      {tab === "channels" && <AdminChannels />}
      {tab === "genres" && <AdminGenres />}
      {tab === "homebuilder" && <AdminHomeBuilder />}
      {tab === "users" && <AdminUsers />}
      {tab === "appearance" && <AdminAppearance />}
      {tab === "settings" && <AdminSettings />}
      {tab === "logs" && <AdminLogs />}
      {tab === "notifications" && <AdminNotifications />}
      {tab === "security" && <AdminSecurity />}
      {tab === "tickets" && <AdminTickets />}
    </div>
  );
}