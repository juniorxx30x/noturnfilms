const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useEffect, useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Plus, Trash2, GripVertical, Eye, EyeOff, Save } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";

export default function AdminHomeBuilder() {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list = await db.entities.HomeSection.list("order", 50);
      setSections(list);
    } catch (e) {} finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const onDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(sections);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);
    setSections(items.map((s, i) => ({ ...s, order: i })));
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      await db.entities.HomeSection.bulkUpdate(
        sections.map((s, i) => ({ id: s.id, order: i, visible: s.visible, title: s.title }))
      );
      toast({ title: "Ordem salva!" });
    } catch (e) {
      toast({ title: "Erro ao salvar", description: String(e.message || e) });
    } finally { setSaving(false); }
  };

  const toggleVisible = (id) => {
    setSections((prev) => prev.map((s) => s.id === id ? { ...s, visible: !s.visible } : s));
  };

  const updateTitle = (id, title) => {
    setSections((prev) => prev.map((s) => s.id === id ? { ...s, title } : s));
  };

  const addSection = async () => {
    try {
      await db.entities.HomeSection.create({
        title: "Nova Seção",
        type: "movies",
        order: sections.length,
        visible: true,
      });
      load();
      toast({ title: "Seção adicionada!" });
    } catch (e) {
      toast({ title: "Erro ao adicionar", description: String(e.message || e) });
    }
  };

  const removeSection = async (id) => {
    if (!confirm("Excluir esta seção?")) return;
    try {
      await db.entities.HomeSection.delete(id);
      load();
    } catch (e) {}
  };

  if (loading) return <div className="h-40 flex items-center justify-center"><div className="w-8 h-8 border-4 border-border border-t-primary rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h3 className="text-lg font-semibold">Construtor da Home</h3>
          <p className="text-sm text-muted-foreground">Arraste para reordenar as seções da página inicial</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={addSection} variant="secondary"><Plus className="w-4 h-4 mr-2" /> Nova Seção</Button>
          <Button onClick={saveAll} disabled={saving} className="bg-primary"><Save className="w-4 h-4 mr-2" /> {saving ? "Salvando..." : "Salvar Ordem"}</Button>
        </div>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <Droppable droppableId="sections">
          {(provided) => (
            <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
              {sections.map((s, index) => (
                <Draggable key={s.id} draggableId={s.id} index={index}>
                  {(provided) => (
                    <div
                      ref={provided.innerRef}
                      {...provided.draggableProps}
                      className={`rounded-xl border border-border bg-card p-3 flex items-center gap-3 ${!s.visible ? "opacity-50" : ""}`}
                    >
                      <span {...provided.dragHandleProps} className="cursor-grab text-muted-foreground hover:text-foreground">
                        <GripVertical className="w-5 h-5" />
                      </span>
                      <Input
                        value={s.title}
                        onChange={(e) => updateTitle(s.id, e.target.value)}
                        className="flex-1"
                      />
                      <span className="text-xs text-muted-foreground hidden sm:block px-2 py-1 rounded bg-secondary">{s.type}</span>
                      <button onClick={() => toggleVisible(s.id)} className="p-2 rounded-lg hover:bg-secondary">
                        {s.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                      <button onClick={() => removeSection(s.id)} className="p-2 rounded-lg hover:bg-destructive/20 hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
    </div>
  );
}