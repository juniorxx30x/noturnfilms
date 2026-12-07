const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React from "react";
import { cn } from "@/lib/utils";

const LOGO_SRC = "https://media.db.com/images/public/6a7d4ec818c614416b4d9894/5877ddfd2_logonf-removebg-preview.png";

export default function Logo({ size = "md", className }) {
  const sizes = {
    sm: "w-9 h-9",
    md: "w-12 h-12",
    lg: "w-16 h-16",
  };
  return (
    <span className={cn("inline-flex items-center select-none", className)}>
      <img
        src={LOGO_SRC}
        alt="Noturn Films"
        className={cn(sizes[size] || sizes.md, "object-contain")}
      />
    </span>
  );
}