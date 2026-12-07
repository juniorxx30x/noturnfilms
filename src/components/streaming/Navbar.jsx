const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Search, Menu, X, ChevronDown, ChevronRight, Bookmark, LogOut, UserCog, LayoutDashboard, HelpCircle, Cast, Download, Bell } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import { useProfile } from "@/lib/ProfileContext";

import Logo from "./Logo";
import SearchOverlay from "./SearchOverlay";
import { cn } from "@/lib/utils";

const NAV = [
  { label: "Início", to: "/" },
  { label: "Filmes", to: "/filmes" },
  { label: "Séries", to: "/series" },
  { label: "Animes", to: "/animes" },
  { label: "Doramas", to: "/doramas" },
  { label: "TV ao Vivo", to: "/tv" },
];

const ICON_BTN =
  "inline-flex h-9 w-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { activeProfile } = useProfile();
  const location = useLocation();
  const dropdownRef = useRef(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    db.entities.Notification.list("-created_date", 50)
      .then((list) => setUnreadCount(list.filter((n) => !n.read).length))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    setMenuOpen(false);
    setProfileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) setProfileOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  const handleLogout = async () => {
    await logout();
    window.location.href = "/login";
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300",
          scrolled ? "border-border bg-background/95" : "border-transparent"
        )}
      >
        <div className="shell flex h-16 items-center gap-6">
          <Link to="/" aria-label="Noturn Films" className="shrink-0">
            <Logo size="md" />
          </Link>

          <nav className="ml-4 hidden items-center gap-7 lg:flex">
            {NAV.map((item) => {
              const active =
                location.pathname === item.to ||
                (item.to !== "/" && location.pathname.startsWith(item.to));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={cn(
                    "relative py-2 text-[13px] font-medium tracking-[-0.01em] transition-colors",
                    active ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "absolute inset-x-0 bottom-0 h-[2px] rounded-full bg-primary transition-opacity duration-200",
                      active ? "opacity-100" : "opacity-0"
                    )}
                  />
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-1">
            <button onClick={() => setSearchOpen(true)} aria-label="Buscar" className={cn(ICON_BTN, "hidden lg:inline-flex")}>
              <Search className="w-[18px] h-[18px]" />
            </button>
            <Link to="/minha-lista" aria-label="Minha lista" className={cn(ICON_BTN, "hidden sm:inline-flex")}>
              <Bookmark className="w-[18px] h-[18px]" />
            </Link>
            <Link to="/suporte" aria-label="Suporte" className={cn(ICON_BTN, "hidden md:inline-flex")}>
              <HelpCircle className="w-[18px] h-[18px]" />
            </Link>
            <Link to="/notificacoes" aria-label="Notificações" className={cn(ICON_BTN, "relative")}>
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-primary" />
              )}
            </Link>

            <span className="mx-1.5 hidden h-5 w-px bg-border sm:block" />

            <div className="relative" ref={dropdownRef}>
              <button
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-1.5 rounded-lg p-1 transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                aria-label="Perfil"
              >
                <span
                  className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-md text-xs font-semibold text-white"
                  style={{ background: activeProfile?.color || "hsl(var(--primary))" }}
                >
                  {activeProfile?.avatar_url ? (
                    <img src={activeProfile.avatar_url} alt="" className="h-full w-full object-cover" />
                  ) : (
                    (activeProfile?.name || "U").charAt(0).toUpperCase()
                  )}
                </span>
                <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 rounded-xl border border-border bg-popover p-1.5 shadow-pop animate-fade-in">
                  <div className="mb-1 border-b border-border px-2.5 py-2">
                    <p className="truncate text-sm font-medium">{activeProfile?.name || user?.email}</p>
                    <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
                  </div>
                  <Link to="/perfis" className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                    <UserCog className="w-4 h-4" /> Trocar perfil
                  </Link>
                  <Link to="/minha-lista" className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                    <Bookmark className="w-4 h-4" /> Minha lista
                  </Link>
                  {user?.role === "admin" && (
                    <Link to="/admin" className="flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                      <LayoutDashboard className="w-4 h-4" /> Painel admin
                    </Link>
                  )}
                  <button onClick={handleLogout} className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-destructive">
                    <LogOut className="w-4 h-4" /> Sair
                  </button>
                </div>
              )}
            </div>

            <button onClick={() => setMenuOpen(true)} aria-label="Menu" className={cn(ICON_BTN, "lg:hidden")}>
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-background lg:hidden">
          <div className="shell flex h-16 shrink-0 items-center justify-between border-b border-border">
            <Logo size="md" />
            <button onClick={() => setMenuOpen(false)} aria-label="Fechar menu" className={ICON_BTN}>
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-4">
            <nav className="divide-y divide-border">
              {NAV.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="flex items-center justify-between py-4 font-heading text-xl font-medium text-foreground"
                >
                  {item.label}
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </Link>
              ))}
            </nav>

            <div className="mt-6 grid grid-cols-2 gap-2">
              <Link to="/minha-lista" className="rounded-lg border border-border px-4 py-3 text-sm text-foreground transition-colors hover:bg-secondary">
                Minha lista
              </Link>
              <Link to="/suporte" className="rounded-lg border border-border px-4 py-3 text-sm text-foreground transition-colors hover:bg-secondary">
                Suporte
              </Link>
              <Link to="/notificacoes" className="rounded-lg border border-border px-4 py-3 text-sm text-foreground transition-colors hover:bg-secondary">
                Notificações
              </Link>
              {user?.role === "admin" && (
                <Link to="/admin" className="rounded-lg border border-border px-4 py-3 text-sm text-foreground transition-colors hover:bg-secondary">
                  Painel admin
                </Link>
              )}
            </div>

            <div className="mt-6 flex gap-2">
              <button className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-border text-sm text-muted-foreground">
                <Cast className="w-4 h-4" /> Transmitir
              </button>
              <button className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-border text-sm text-muted-foreground">
                <Download className="w-4 h-4" /> Baixar
              </button>
            </div>
          </div>
        </div>
      )}

      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}