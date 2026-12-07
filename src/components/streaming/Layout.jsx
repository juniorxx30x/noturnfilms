const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Outlet, useLocation, Navigate, Link } from "react-router-dom";
import Navbar from "./Navbar";
import Logo from "./Logo";
import { useProfile } from "@/lib/ProfileContext";

import { Facebook, Twitter, Instagram } from "lucide-react";
import { applyThemeColors } from "@/lib/theme";
import BottomNav from "./BottomNav";
import { AdShieldProvider } from "@/components/adshield/AdShield";
import AssistantLauncher from "@/components/ai/AssistantLauncher";

const FOOTER_LINK = "text-sm text-muted-foreground transition-colors hover:text-foreground";

export default function Layout() {
  const { activeProfile, loading } = useProfile();
  const location = useLocation();
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    db.entities.SiteSettings.list("-updated_date", 1)
      .then((s) => {
        setSettings(s[0] || null);
        applyThemeColors(s[0]);
      })
      .catch(() => {});
  }, []);

  if (!loading && !activeProfile && location.pathname !== "/perfis") {
    return <Navigate to="/perfis" replace />;
  }

  const about = settings?.footer_about || "Sua plataforma de streaming premium. Filmes, séries, animes, doramas e TV ao vivo em um só lugar.";
  const copyright = settings?.footer_copyright || `© ${new Date().getFullYear()} Noturn Films. Todos os direitos reservados.`;
  const socials = [
    { url: settings?.footer_facebook, icon: Facebook, label: "Facebook" },
    { url: settings?.footer_twitter, icon: Twitter, label: "Twitter" },
    { url: settings?.footer_instagram, icon: Instagram, label: "Instagram" },
  ].filter((s) => s.url);

  return (
    <AdShieldProvider>
    <div className="flex min-h-screen flex-col bg-background">
      <Navbar />
      <main className="flex-1 pb-16 pt-16 lg:pb-0">
        <Outlet />
      </main>

      <footer className="app-hide mt-20 hidden border-t border-border lg:block">
        <div className="shell py-14">
          <div className="grid gap-10 md:grid-cols-12">
            <div className="md:col-span-6 lg:col-span-5">
              <Logo size="sm" className="mb-4" />
              <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">{about}</p>
              {socials.length > 0 && (
                <div className="mt-5 flex items-center gap-2">
                  {socials.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={s.label}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground"
                    >
                      <s.icon className="h-4 w-4" />
                    </a>
                  ))}
                </div>
              )}
            </div>

            <div className="md:col-span-3 lg:col-span-3 lg:col-start-7">
              <h4 className="mb-4 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Navegação</h4>
              <nav className="flex flex-col gap-2.5">
                <Link to="/filmes" className={FOOTER_LINK}>Filmes</Link>
                <Link to="/series" className={FOOTER_LINK}>Séries</Link>
                <Link to="/animes" className={FOOTER_LINK}>Animes</Link>
                <Link to="/doramas" className={FOOTER_LINK}>Doramas</Link>
                <Link to="/tv" className={FOOTER_LINK}>TV ao Vivo</Link>
              </nav>
            </div>

            <div className="md:col-span-3 lg:col-span-2">
              <h4 className="mb-4 text-[11px] font-medium uppercase tracking-[0.16em] text-muted-foreground">Conta</h4>
              <nav className="flex flex-col gap-2.5">
                <Link to="/minha-lista" className={FOOTER_LINK}>Minha Lista</Link>
                <Link to="/perfis" className={FOOTER_LINK}>Perfis</Link>
                <Link to="/notificacoes" className={FOOTER_LINK}>Notificações</Link>
                <Link to="/suporte" className={FOOTER_LINK}>Suporte</Link>
              </nav>
            </div>
          </div>
        </div>

        <div className="border-t border-border">
          <div className="shell flex flex-col items-start justify-between gap-2 py-6 sm:flex-row sm:items-center">
            <p className="text-xs text-muted-foreground">{copyright}</p>
            <p className="text-xs text-muted-foreground">Feito para assistir sem distrações.</p>
          </div>
        </div>
      </footer>

      <AssistantLauncher />
      <BottomNav />
    </div>
    </AdShieldProvider>
  );
}