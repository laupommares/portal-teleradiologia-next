"use client";

import { Folder, Loader2, Paperclip } from "lucide-react";
import { useRef, useState, type SubmitEvent } from "react";

import { saveHistory } from "@/app/actions/studies";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { CHECKBOX, TEXTAREA } from "@/components/ui/field";
import { Modal, MODAL_FOOTER } from "@/components/ui/modal";
import { useAction } from "@/components/ui/use-action";
import { fail, type ActionResult } from "@/lib/result";
import type { ClinicHistory } from "@/lib/types";
import { attachmentError } from "@/lib/upload";

import { PatientChip } from "./patient-chip";

type Props = { studyId: number; patientName: string; history: ClinicHistory; onClose: () => void };

const SAVE_ERROR = "No se pudo guardar la historia clínica. Volver a intentarlo en unos minutos.";

export function HistoryModal({ studyId, patientName, history, onClose }: Props) {
  const [description, setDescription] = useState(history.description);
  const [files, setFiles] = useState<File[]>([]);
  const [attaching, setAttaching] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { pending, errors, run } = useAction();

  async function save(): Promise<ActionResult> {
    for (const file of files) {
      const error = attachmentError(file.name, file.size);
      if (error) return fail(error);
    }
    // Los archivos van por una ruta aparte: las acciones de servidor no admiten 100 MB.
    for (const file of files) {
      const response = await fetch(`/study/${studyId}/attachments`, {
        method: "POST",
        body: file,
        headers: { "content-type": "application/octet-stream", "x-file-name": encodeURIComponent(file.name) },
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        return fail(body?.error ?? SAVE_ERROR);
      }
      setFiles((list) => list.filter((item) => item !== file));
    }
    return saveHistory(studyId, description, files.length > 0);
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    run(save, { onSuccess: onClose });
  }

  return (
    <Modal title="Historia clínica" subtitle="Descripción y archivos del paciente" onClose={onClose}>
      <PatientChip name={patientName} />
      <form onSubmit={submit} className="flex flex-col gap-4">
        <textarea
          name="description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className={`min-h-50 ${TEXTAREA}`}
          placeholder="Antecedentes, motivo de consulta, datos relevantes"
        />
        {files.length > 0 && <FileList title="Archivos seleccionados" names={files.map((file) => file.name)} />}
        {history.attachments.length > 0 && <FileList title="Archivos guardados" names={history.attachments.map((file) => file.name)} />}
        <AlertMessage message={errors.form} />
        <label className="flex cursor-pointer items-center gap-3 font-medium">
          <input type="radio" name="attach" checked={attaching} onChange={() => setAttaching(true)} className={CHECKBOX} />
          Adjuntar archivos
        </label>
        {attaching && (
          <div className="flex flex-col gap-3">
            {pending && files.length > 0 && (
              <p className="flex items-center gap-1.5 text-muted-foreground">
                <Loader2 className="size-4 animate-spin" />
                Subiendo archivos...
              </p>
            )}
            <input ref={input} type="file" multiple accept=".zip,.jpg,.jpeg,.png,.pdf" className="sr-only" onChange={(event) => setFiles([...(event.target.files ?? [])])} />
            <Button variant="outline" icon={Paperclip} className="w-full" onClick={() => input.current?.click()}>
              Seleccionar archivos
            </Button>
          </div>
        )}
        <div className={`mt-2 ${MODAL_FOOTER}`}>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={pending}>
            Guardar
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function FileList({ title, names }: { title: string; names: string[] }) {
  return (
    <div className="rounded-lg bg-muted p-3">
      <h3 className="mb-2 flex items-center gap-2 font-semibold">
        <Folder className="size-4 text-muted-foreground" />
        {title}
        <span className="font-normal text-muted-foreground">
          ({names.length} {names.length === 1 ? "archivo" : "archivos"})
        </span>
      </h3>
      <ul className="scrollbar-soft max-h-40 space-y-1 overflow-y-auto">
        {names.map((name, index) => (
          <li key={index} className="flex gap-2">
            <span className="text-muted-foreground tabular-nums">{String(index + 1).padStart(2, "0")}.</span>
            <span className="truncate">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
