import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Film, Tv, Sparkles, Play, ArrowRight } from "lucide-react";
import { tmdb } from "@/lib/tmdb";
import Logo from "@/components/streaming/Logo";
import { cn } from "@/lib/utils";

const FEATURES = [
  { icon: Film, label: "Filmes & Séries", text: "Catálogo em alta definição" },
  { icon: Tv, label: "TV ao vivo", text: "Canais autorizados" },
  { icon: Sparkles, label: "Animes & Doramas", text: "Novos episódios toda semana" },
];

export default function Landing() {
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    tmdb.trending().then((items) => setFeatured(items.slice(0, 9))).catch(() => {});
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="shell flex h-20 items-center justify-between">
        <Logo size="md" />
        <div className="flex items-center gap-1">
          <Link
            to="/login"
            className="hidden h-10 items-center rounded-lg px-4 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:inline-flex"
          >
            Entrar
          </Link>
          <Link
            to="/register"
            className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Criar conta
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <div className="shell grid gap-12 py-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16 lg:py-20">
          <div className="animate-fade-in-up">
            <span className="eyebrow">Streaming premium</span>
            <h1 className="mt-4 font-heading text-[2.5rem] font-semibold leading-[0.95] tracking-display text-balance sm:text-6xl lg:text-[4rem]">
              Cinema, séries e TV ao vivo <span className="text-primary">em um só lugar.</span>
            </h1>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Milhares de filmes, séries, animes e doramas — além de canais ao vivo. Uma conta, até seis perfis com listas independentes.
            </p>

            <div className="mt-8 flex flex-col gap-2.5 sm:flex-row">
              <Link
                to="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-7 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <Play className="w-4 h-4" fill="currentColor" /> Começar agora
              </Link>
              <Link
                to="/login"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-border px-6 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
              >
                Já tenho conta <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <dl className="mt-12 grid gap-6 border-t border-border pt-7 sm:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.label}>
                  <f.icon className="mb-2 h-4 w-4 text-primary" />
                  <dt className="text-[13px] font-medium">{f.label}</dt>
                  <dd className="mt-0.5 text-[11px] text-muted-foreground">{f.text}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="animate-fade-in">
            <div className="grid grid-cols-3 gap-2 sm:gap-3">
              {featured.length > 0
                ? featured.map((item, i) => (
                    <div
                      key={item.id}
                      className={cn(
                        "aspect-[2/3] overflow-hidden rounded-lg border border-border bg-secondary",
                        i % 3 === 1 && "sm:translate-y-5"
                      )}
                    >
                      {item.poster_url && (
                        <img
                          src={item.poster_url}
                          alt=""
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      )}
                    </div>
                  ))
                : Array.from({ length: 9 }).map((_, i) => (
                    <div key={i} className="aspect-[2/3] rounded-lg border border-border bg-secondary" />
                  ))}
            </div>
          </div>
        </div>
      </main>

      <footer className="border-t border-border">
        <div className="shell flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} Noturn Films</span>
          <span>Filmes · Séries · Animes · Doramas · TV ao vivo</span>
        </div>
      </footer>
    </div>
  );
}