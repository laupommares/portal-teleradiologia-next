"use client";

import { SearchX } from "lucide-react";
import { useRouter } from "next/navigation";

import { Button } from "./ui/button";

export function ErrorScreen() {
  const router = useRouter();
  return (
    <div className="mx-auto flex min-h-[75svh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <span className="mb-4 flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <SearchX className="size-6" />
      </span>
      <h1 className="text-2xl font-semibold">Se produjo un error</h1>
      <p className="mt-1 text-sm text-muted-foreground">La página no existe o no se pudo cargar.</p>
      <div className="mt-6 flex gap-2">
        <Button variant="surface" onClick={() => router.back()}>
          Volver
        </Button>
        <Button href="/">Ir al inicio</Button>
      </div>
    </div>
  );
}
