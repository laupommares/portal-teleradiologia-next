"use client";

import { CloudUpload, Folder, FolderOpen, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { isForbiddenFile } from "@/lib/upload";

const GENERIC_ERROR = "No se pudo subir la carpeta. Volver a intentarlo.";

class UploadError extends Error {}

async function send(url: string, init: RequestInit) {
  const response = await fetch(url, { method: "POST", ...init });
  if (response.ok) return;
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  throw new UploadError(body?.error ?? GENERIC_ERROR);
}

export function UploadView() {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [progress, setProgress] = useState<number | null>(null);
  const loading = progress !== null;
  const folder = files[0]?.webkitRelativePath.split("/")[0];

  useEffect(() => {
    if (!loading) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [loading]);

  async function upload() {
    if (!files.length) {
      toast("error", "Seleccionar una carpeta antes de subir.");
      return;
    }
    setProgress(0);
    const batch = crypto.randomUUID();
    try {
      let done = 0;
      for (const file of files) {
        if (!isForbiddenFile(file.name)) {
          await send("/upload/chunked", {
            body: file,
            headers: { "content-type": "application/octet-stream", "x-batch-uid": batch, "x-relative-path": encodeURIComponent(file.webkitRelativePath) },
          });
        }
        done++;
        setProgress(Math.round((done / files.length) * 100));
      }
      await send("/upload/batch-complete", { body: JSON.stringify({ batchUid: batch }), headers: { "content-type": "application/json" } });
      toast("info", "Archivos subidos. Se enviará una notificación cuando los estudios estén procesados.");
      setFiles([]);
    } catch (error) {
      toast("error", error instanceof UploadError ? error.message : GENERIC_ERROR);
    } finally {
      setProgress(null);
    }
  }

  return (
    <Card className="p-4 sm:p-6">
      <div className="flex flex-col items-center gap-6 rounded-xl border border-dashed border-input px-4 py-12">
        <input
          ref={(node) => {
            input.current = node;
            node?.setAttribute("webkitdirectory", "");
          }}
          type="file"
          multiple
          className="sr-only"
          onChange={(event) => {
            setFiles([...(event.target.files ?? [])]);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          disabled={loading}
          onClick={() => input.current?.click()}
          className="flex cursor-pointer flex-col items-center gap-3 rounded-lg p-2 transition-opacity disabled:cursor-default disabled:opacity-50"
        >
          <span className="flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <CloudUpload className="size-6" />
          </span>
          <span className="text-center font-medium">Seleccionar la carpeta con los estudios</span>
        </button>
        {files.length > 0 && (
          <p className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-accent px-3 py-1 font-medium text-accent-foreground">
            <Folder className="size-3.5 shrink-0" />
            <span className="sr-only">Carpeta seleccionada:</span>
            <span className="truncate">{folder}</span>
          </p>
        )}
        {loading ? (
          <div className="flex w-full max-w-md flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="size-4 animate-spin" />
                Subiendo carpeta...
              </span>
              <span className="text-muted-foreground tabular-nums">{progress}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
              <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          </div>
        ) : (
          <div className="flex gap-2 max-sm:w-full max-sm:flex-col">
            <Button variant="outline" icon={FolderOpen} onClick={() => input.current?.click()}>
              Seleccionar carpeta
            </Button>
            <Button icon={CloudUpload} onClick={upload}>
              Subir carpeta
            </Button>
          </div>
        )}
      </div>
    </Card>
  );
}
