import React, { useState } from "react";
import { useLocation } from "react-router-dom";
import { Sparkles, X } from "lucide-react";
import AssistantPanel from "./AssistantPanel";

export default function AssistantLauncher() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  if (location.pathname === "/assistente") return null;

  return (
    <>
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="app-hide fixed bottom-20 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-primary/40 bg-card px-4 py-2.5 text-[12.5px] font-medium shadow-pop transition-transform hover:-translate-y-0.5 lg:bottom-6 lg:right-6"
          aria-label="Falar com a Luna"
        >
          <Sparkles className="h-4 w-4 text-primary" />
          Luna
        </button>
      )}

      {open && (
        <div className="fixed inset-x-0 bottom-0 z-[70] sm:inset-auto sm:bottom-6 sm:right-6">
          <div className="h-[82vh] w-full overflow-hidden rounded-t-2xl border border-border bg-card shadow-pop sm:h-[min(660px,82vh)] sm:w-[420px] sm:rounded-2xl">
            <AssistantPanel onClose={() => setOpen(false)} />
          </div>
        </div>
      )}
    </>
  );
}