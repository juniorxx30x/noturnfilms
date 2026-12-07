const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Smartphone, Download } from "lucide-react";

import { toast } from "@/components/ui/use-toast";

export default function ApkBanner() {
  const [apkUrl, setApkUrl] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const list = await db.entities.SiteSettings.list("-updated_date", 1);
        setApkUrl(list[0]?.apk_url || "");
      } catch {
        setApkUrl("");
      }
    })();
  }, []);

  const download = () => {
    if (!apkUrl) {
      toast({
        title: "Aplicativo em preparação",
        description: "O download para Android será liberado em breve.",
      });
      return;
    }
    const a = document.createElement("a");
    a.href = apkUrl;
    a.target = "_blank";
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  return (
    <section className="app-hide mb-10 px-4 sm:mb-12 sm:px-6 lg:px-10">
      <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border text-primary">
            <Smartphone className="w-4 h-4" />
          </span>
          <div>
            <p className="font-heading text-sm font-semibold">Noturn Films no seu Android</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              Instale o app e abra o site direto do celular, com a mesma conta.
            </p>
          </div>
        </div>
        <button
          onClick={download}
          className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background active:bg-primary/95"
        >
          <Download className="w-4 h-4" /> Baixar APK
        </button>
      </div>
    </section>
  );
}