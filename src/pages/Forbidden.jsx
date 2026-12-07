const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React from "react";
import { ShieldAlert } from "lucide-react";
import ErrorState from "@/components/streaming/ErrorState";

export default function Forbidden() {
  return (
    <ErrorState
      code="403"
      icon={ShieldAlert}
      title="Acesso negado"
      description="Você não tem permissão para acessar esta área. A verificação é feita no backend pelo db."
    />
  );
}