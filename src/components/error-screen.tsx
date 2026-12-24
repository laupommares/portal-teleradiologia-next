"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Icon } from "./ui/icon";

export function ErrorScreen() {
  const router = useRouter();
  return (
    <div className="mx-auto flex h-[calc(100vh-82px)] max-w-lg flex-col items-center justify-center px-6 text-center md:h-[calc(100vh-64px)]">
      <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-accent text-white shadow-lg">
        <Icon name="error_outline" className="text-5xl!" />
      </div>
      <h1 className="mb-3 text-4xl font-bold text-primary">Se produjo un error</h1>
      <p className="mb-6 text-lg text-secondary">La página no existe o no se pudo cargar.</p>
      <div className="flex justify-center gap-4">
        <button type="button" onClick={() => router.back()} className="cursor-pointer rounded-lg bg-gray-200 px-6 py-3 text-sm shadow transition hover:bg-gray-300">
          Volver
        </button>
        <Link href="/" className="rounded-lg bg-accent px-6 py-3 text-sm text-white shadow transition hover:bg-hover">
          Ir al inicio
        </Link>
      </div>
    </div>
  );
}
