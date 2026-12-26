"use client";

import "trix/dist/trix.css";

import { createElement, useEffect, useRef } from "react";

type TrixElement = HTMLElement & { editor?: { loadHTML: (html: string) => void } };

type Props = {
  initialValue: string;
  onChange: (html: string) => void;
  /** Al cambiar `version`, el editor carga `initialValue` de nuevo (por ejemplo, al aplicar una plantilla). */
  version?: number;
  className?: string;
};

const LANG = {
  bold: "Negrita", italic: "Cursiva", strike: "Tachado", link: "Enlace", heading1: "Título", quote: "Cita", code: "Código",
  bullets: "Viñetas", numbers: "Numeración", outdent: "Reducir nivel", indent: "Aumentar nivel", undo: "Deshacer", redo: "Rehacer",
  url: "Dirección", urlPlaceholder: "https://ejemplo.com", unlink: "Quitar enlace", remove: "Quitar", captionPlaceholder: "", attachFiles: "",
};

export function RichEditor({ initialValue, onChange, version = 0, className = "" }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const change = useRef(onChange);
  const value = useRef(initialValue);

  useEffect(() => {
    change.current = onChange;
    value.current = initialValue;
  });

  useEffect(() => {
    const root = host.current!;
    let alive = true;
    const element = () => root.querySelector<TrixElement>("trix-editor");
    const load = () => element()?.editor?.loadHTML(value.current);
    const onInput = () => change.current((root.querySelector("input[type=hidden]") as HTMLInputElement).value);
    const blockFiles = (event: Event) => event.preventDefault();

    root.addEventListener("trix-initialize", load);
    root.addEventListener("trix-change", onInput);
    root.addEventListener("trix-file-accept", blockFiles);
    void import("trix").then(({ default: Trix }) => {
      if (!alive) return;
      Object.assign(Trix.config.lang, LANG);
      load();
    });
    return () => {
      alive = false;
      root.removeEventListener("trix-initialize", load);
      root.removeEventListener("trix-change", onInput);
      root.removeEventListener("trix-file-accept", blockFiles);
    };
  }, []);

  useEffect(() => {
    if (version > 0) host.current?.querySelector<TrixElement>("trix-editor")?.editor?.loadHTML(value.current);
  }, [version]);

  return (
    <div ref={host} className="rich-editor flex min-h-0 flex-1 flex-col">
      <input id="rich-editor-input" type="hidden" />
      {createElement("trix-editor", { input: "rich-editor-input", class: `bg-card text-sm leading-relaxed ${className}` })}
    </div>
  );
}
