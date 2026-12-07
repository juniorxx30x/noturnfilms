import React from "react";
import { ServerCrash } from "lucide-react";
import ErrorState from "@/components/streaming/ErrorState";

export default function ServerError() {
  return (
    <ErrorState
      code="500"
      icon={ServerCrash}
      title="Erro no servidor"
      description="Algo deu errado do nosso lado. Tente novamente em instantes."
    />
  );
}