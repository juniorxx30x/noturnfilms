const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { Save, Palette, Image as ImageIcon } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { applyThemeColors } from "@/lib/theme";
import FileUpload from "./FileUpload";

export default function AdminAppearance() {
  const [form, setForm] = useState({
    site_name: "NOTURN FILMS",
    logo_url: "",
    favicon_url: "",
    primary_color: "#7c3aed",
    secondary_color: "#1e1b2e",
    button_color: "#9d2bce",
    background_color: "#0d0a14",
    gradient_from: "#7c3aed",
    gradient_to: "#9d2bce",
    card_style: "default",
    player_browser_warning: true,
    hero_movie_id: "",
  });
  const [settingsId, setSettingsId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const settings = await db.entities.SiteSettings.list("-updated_date", 1);
        if (settings[0]) {
          setSettingsId(settings[0].id);
          setForm((f) => ({ ...f, ...settings[0] }));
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
      applyThemeColors(form);
      toast({ title: "Aparência salva com sucesso!" });
    } catch (e) {
      toast({ title: "Erro ao salvar", description: String(e.message || e) });
    } finally { setSaving(false); }
  };

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  if (loading) return <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  const colors = [
    { key: "primary_color", label: "Cor primária" },
    { key: "secondary_color", label: "Cor secundária" },
    { key: "button_color", label: "Cor de botões" },
    { key: "gradient_from", label: "Gradiente início" },
    { key: "gradient_to", label: "Gradiente fim" },
  ];

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h3 className="font-semibold flex items-center gap-2"><Palette className="w-5 h-5 text-primary" /> Identidade visual</h3>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label className="mb-1.5 block">Nome do site</Label>
            <Input value={form.site_name || ""} onChange={(e) => set("site_name", e.target.value)} />
          </div>
          <div>
            <Label className="mb-1.5 block">ID do filme em destaque (TMDB)</Label>
            <Input value={form.hero_movie_id || ""} onChange={(e) => set("hero_movie_id", e.target.value)} placeholder="Ex: 558449" />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <FileUpload label="Logo (PNG)" value={form.logo_url} onChange={(v) => set("logo_url", v)} accept="image/png" />
          <FileUpload label="Favicon" value={form.favicon_url} onChange={(v) => set("favicon_url", v)} />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h3 className="font-semibold flex items-center gap-2"><Palette className="w-5 h-5 text-primary" /> Cores do tema</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {colors.map((c) => (
            <div key={c.key}>
              <Label className="mb-1.5 block">{c.label}</Label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form[c.key] || "#7c3aed"}
                  onChange={(e) => set(c.key, e.target.value)}
                  className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border border-border"
                />
                <Input value={form[c.key] || ""} onChange={(e) => set(c.key, e.target.value)} className="flex-1" />
              </div>
            </div>
          ))}
        </div>
        <div>
          <Label className="mb-1.5 block">Cor de fundo</Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              value={form.background_color || "#0d0a14"}
              onChange={(e) => set("background_color", e.target.value)}
              className="w-10 h-10 rounded-lg cursor-pointer bg-transparent border border-border"
            />
            <Input value={form.background_color || ""} onChange={(e) => set("background_color", e.target.value)} className="flex-1" />
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h3 className="font-semibold">Configurações do player</h3>
        <label className="flex items-center gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={form.player_browser_warning !== false}
            onChange={(e) => set("player_browser_warning", e.target.checked)}
            className="w-4 h-4 rounded"
          />
          <span className="text-sm">Exibir aviso sobre navegadores no player</span>
        </label>
      </div>

      <Button onClick={save} disabled={saving} className="bg-primary">
        {saving ? "Salvando..." : <><Save className="w-4 h-4 mr-2" /> Salvar aparência</>}
      </Button>
    </div>
  );
}