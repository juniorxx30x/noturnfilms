import React from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import AssistantPanel from "@/components/ai/AssistantPanel";

export default function Assistente() {
  return (
    <div className="shell py-6">
      <Link to="/" className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Início
      </Link>
      <div className="mx-auto h-[calc(100vh-11rem)] max-w-2xl overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <AssistantPanel />
      </div>
    </div>
  );
}