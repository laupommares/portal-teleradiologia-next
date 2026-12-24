"use client";

import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon, Spinner } from "@/components/ui/icon";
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
    <div className="flex w-full flex-col items-center px-4 py-16">
      <div className="flex w-full flex-col items-center justify-center gap-4 rounded-lg border-2 border-dashed border-gray bg-white p-8 shadow-lg md:w-2/3">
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
          className="flex cursor-pointer flex-col items-center justify-center gap-4 text-secondary disabled:cursor-default disabled:opacity-50"
        >
          <Icon name="cloud_upload" className="text-6xl! text-accent" />
          <span className="text-center text-sm">Seleccionar la carpeta con los estudios</span>
        </button>
        {loading ? (
          <>
            <div className="mt-8 flex items-center gap-2 text-sm text-accent">
              <Spinner className="text-base!" />
              Subiendo carpeta...
            </div>
            <div className="mt-4 h-4 w-full max-w-xl overflow-hidden rounded bg-gray-200">
              <div className="h-4 rounded bg-accent transition-all" style={{ width: `${progress}%` }} />
            </div>
            <p className="mt-2 text-center text-sm text-secondary">{progress}%</p>
          </>
        ) : (
          <div className="mt-8 flex items-center justify-center gap-4 max-md:flex-col">
            <Button color="outline" onClick={() => input.current?.click()}>
              Seleccionar carpeta
            </Button>
            <Button onClick={upload}>Subir carpeta</Button>
          </div>
        )}
        {files.length > 0 && (
          <div className="mt-4 w-full max-w-xl rounded-lg border border-gray bg-gray-50 p-4 text-xs shadow-inner">
            <h3 className="mb-2 font-semibold text-secondary">Carpeta seleccionada</h3>
            <div className="mb-2 flex items-center gap-1 font-medium text-secondary">
              <Icon name="drive_folder_upload" className="text-base! text-accent" />
              <span>{folder}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
