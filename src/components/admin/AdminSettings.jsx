const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Save, Settings, Search, Plug, Play, Wrench, FileText } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import FileUpload from "./FileUpload";

export default function AdminSettings() {
  const [subtab, setSubtab] = useState("general");
  const [form, setForm] = useState({});
  const [settingsId, setSettingsId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const settings = await db.entities.SiteSettings.list("-updated_date", 1);
        if (settings[0]) {
          setSettingsId(settings[0].id);
          setForm(settings[0]);
        }
      } catch (e) {} finally { setLoading(false); }
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      if (settingsId) {
        await db.entities.SiteSettings.update(settingsId, form);
      } else {
        const created = await db.entities.SiteSettings.create(form);
        setSettingsId(created.id);
      }
      toast({ title: "Configurações salvas!" });
    } catch (e) {
      toast({ title: "Erro ao salvar", description: String(e.message || e) });
    } finally { setSaving(false); }
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  if (loading) return <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  const subtabs = [
    { id: "general", label: "Geral", icon: Settings },
    { id: "seo", label: "SEO", icon: Search },
    { id: "apis", label: "APIs", icon: Plug },
    { id: "player", label: "Player", icon: Play },
    { id: "footer", label: "Rodapé", icon: FileText },
    { id: "maintenance", label: "Manutenção", icon: Wrench },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto no-scrollbar">
        {subtabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setSubtab(t.id)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors ${
              subtab === t.id ? "bg-primary text-white" : "bg-secondary text-muted-foreground hover:text-foreground"
            }`}
          >
            <t.icon className="w-4 h-4" /> {t.label}
          </button>
        ))}
      </div>

      {subtab === "general" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="font-semibold">Configurações gerais</h3>
          <div>
            <Label className="mb-1.5 block">Nome do site</Label>
            <Input value={form.site_name || ""} onChange={(e) => set("site_name", e.target.value)} />
          </div>
          <div>
            <Label className="mb-1.5 block">Texto de boas-vindas</Label>
            <textarea value={form.welcome_text || ""} onChange={(e) => set("welcome_text", e.target.value)} rows={2} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" placeholder="Bem-vindo ao Noturn Films..." />
          </div>
          <div>
            <Label className="mb-1.5 block">ID do filme em destaque (TMDB)</Label>
            <Input value={form.hero_movie_id || ""} onChange={(e) => set("hero_movie_id", e.target.value)} placeholder="Ex: 558449" />
          </div>
          <div>
            <Label className="mb-1.5 block">Link do APK (Android)</Label>
            <Input value={form.apk_url || ""} onChange={(e) => set("apk_url", e.target.value)} placeholder="https://.../app.apk" />
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Cole o link do APK gerado em Publicar → Mobile app. O botão de download da home usa este endereço.
            </p>
          </div>
        </div>
      )}

      {subtab === "seo" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="font-semibold">Configurações de SEO</h3>
          <div>
            <Label className="mb-1.5 block">Título SEO</Label>
            <Input value={form.seo_title || ""} onChange={(e) => set("seo_title", e.target.value)} placeholder="Noturn Films - Streaming Premium" />
          </div>
          <div>
            <Label className="mb-1.5 block">Meta description</Label>
            <textarea value={form.meta_description || ""} onChange={(e) => set("meta_description", e.target.value)} rows={3} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" placeholder="Assista filmes, séries, animes e doramas..." />
          </div>
          <div>
            <Label className="mb-1.5 block">Palavras-chave (vírgula)</Label>
            <Input value={form.meta_keywords || ""} onChange={(e) => set("meta_keywords", e.target.value)} placeholder="filmes, séries, streaming, animes" />
          </div>
          <FileUpload label="Imagem Open Graph" value={form.og_image || ""} onChange={(v) => set("og_image", v)} />
        </div>
      )}

      {subtab === "apis" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-3">
          <h3 className="font-semibold flex items-center gap-2">
            <Plug className="w-5 h-5 text-primary" /> Chaves de API
          </h3>
          <p className="text-sm text-muted-foreground">
            Chaves e tokens não são mais gravados no banco de dados do app — esse campo era legível por qualquer
            usuário. Cadastre segredos em <strong>Dashboard → Secrets</strong>: eles ficam disponíveis apenas para as
            funções de backend, nunca no navegador.
          </p>
        </div>
      )}

      {subtab === "player" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="font-semibold">Configurações do player</h3>
          <div>
            <Label className="mb-1.5 block">Servidor padrão</Label>
            <Input value={form.player_default_server || ""} onChange={(e) => set("player_default_server", e.target.value)} placeholder="embedplayapi.top" />
          </div>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.player_browser_warning !== false} onChange={(e) => set("player_browser_warning", e.target.checked)} className="w-4 h-4" />
            <span className="text-sm">Exibir aviso sobre navegadores no player</span>
          </label>
        </div>
      )}

      {subtab === "footer" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="font-semibold">Rodapé do site</h3>
          <div>
            <Label className="mb-1.5 block">Texto sobre o site</Label>
            <textarea value={form.footer_about || ""} onChange={(e) => set("footer_about", e.target.value)} rows={3} className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm" placeholder="Sua plataforma de streaming premium..." />
          </div>
          <div>
            <Label className="mb-1.5 block">Copyright</Label>
            <Input value={form.footer_copyright || ""} onChange={(e) => set("footer_copyright", e.target.value)} placeholder="© 2026 Noturn Films. Todos os direitos reservados." />
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <Label className="mb-1.5 block">Facebook URL</Label>
              <Input value={form.footer_facebook || ""} onChange={(e) => set("footer_facebook", e.target.value)} placeholder="https://facebook.com/..." />
            </div>
            <div>
              <Label className="mb-1.5 block">Twitter URL</Label>
              <Input value={form.footer_twitter || ""} onChange={(e) => set("footer_twitter", e.target.value)} placeholder="https://twitter.com/..." />
            </div>
            <div>
              <Label className="mb-1.5 block">Instagram URL</Label>
              <Input value={form.footer_instagram || ""} onChange={(e) => set("footer_instagram", e.target.value)} placeholder="https://instagram.com/..." />
            </div>
          </div>
        </div>
      )}

      {subtab === "maintenance" && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <h3 className="font-semibold">Manutenção</h3>
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" checked={form.maintenance_mode || false} onChange={(e) => set("maintenance_mode", e.target.checked)} className="w-4 h-4" />
            <span className="text-sm">Modo de manutenção (bloqueia acesso ao site)</span>
          </label>
        </div>
      )}

      <Button onClick={save} disabled={saving} className="bg-primary">
        {saving ? "Salvando..." : <><Save className="w-4 h-4 mr-2" /> Salvar configurações</>}
      </Button>
    </div>
  );
}