import React from "react";
import Logo from "@/components/streaming/Logo";

export default function AuthLayout({ icon: Icon, title, subtitle, footer, children }) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      <div className="flex flex-1 items-center justify-center px-5 py-12">
        <div className="w-full max-w-[420px] animate-slide-up">
          <div className="mb-8 text-center">
            <a href="/" className="inline-flex justify-center" aria-label="Noturn Films">
              <Logo size="lg" />
            </a>
            <h1 className="mt-6 font-heading text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
            {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
          </div>

          <div className="rounded-xl border border-border bg-card p-6 sm:p-8">
            {children}
          </div>

          {footer && (
            <p className="mt-6 text-center text-sm text-muted-foreground">{footer}</p>
          )}
        </div>
      </div>
    </div>
  );
}