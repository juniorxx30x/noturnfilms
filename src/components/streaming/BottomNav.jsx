import React from "react";
import { Link, useLocation } from "react-router-dom";
import { Home as HomeIcon, Search, Bookmark, User } from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/", label: "Início", icon: HomeIcon },
  { to: "/busca", label: "Buscar", icon: Search },
  { to: "/minha-lista", label: "Lista", icon: Bookmark },
  { to: "/perfis", label: "Perfil", icon: User },
];

export default function BottomNav() {
  const location = useLocation();
  return (
    <nav className="app-hide fixed inset-x-0 bottom-0 z-50 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="flex h-16 items-stretch px-1">
        {items.map((item) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors",
                active ? "text-foreground" : "text-muted-foreground"
              )}
            >
              <span
                className={cn(
                  "absolute top-0 h-[2px] w-8 rounded-full bg-primary transition-opacity",
                  active ? "opacity-100" : "opacity-0"
                )}
              />
              <item.icon className={cn("h-5 w-5", active && "text-primary")} />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}