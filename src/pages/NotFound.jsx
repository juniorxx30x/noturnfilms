import React, { useEffect } from "react";
import ErrorState from "@/components/streaming/ErrorState";

export default function NotFound() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "prerender-status-code";
    meta.content = "404";
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  return (
    <ErrorState
      code="404"
      title="Página não encontrada"
      description="O conteúdo que você procura pode ter sido removido ou nunca existiu nesta dimensão."
    />
  );
}