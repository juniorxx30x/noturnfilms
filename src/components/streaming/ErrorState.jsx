import React from "react";
import { Link } from "react-router-dom";
import Logo from "./Logo";

export default function ErrorState({ code, title, description, icon: Icon }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-6 py-16 text-center">
      <Logo size="md" className="mb-10" />
      <p className="font-heading text-[5rem] font-semibold leading-none tracking-display sm:text-[7rem]">
        {code}
      </p>
      <h1 className="mt-3 flex items-center justify-center gap-2 font-heading text-lg font-medium">
        {Icon && <Icon className="h-4 w-4 text-primary" />}
        {title}
      </h1>
      <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      <Link
        to="/"
        className="mt-7 inline-flex h-11 items-center rounded-lg bg-primary px-6 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Voltar ao início
      </Link>
    </div>
  );
}