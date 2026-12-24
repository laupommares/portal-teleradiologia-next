"use client";

import { useRef, useState, type SubmitEvent } from "react";

import { saveHistory } from "@/app/actions/studies";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { Icon, Spinner } from "@/components/ui/icon";
import { Modal } from "@/components/ui/modal";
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
    <Modal icon="monitor_heart" title="Historia clínica" subtitle="Descripción y archivos del paciente" onClose={onClose}>
      <PatientChip name={patientName} />
      <form onSubmit={submit} className="space-y-4">
        <textarea
          name="description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          className="min-h-50 w-full resize-none rounded-lg border border-gray px-3 py-2"
          placeholder="Antecedentes, motivo de consulta, datos relevantes"
        />
        {files.length > 0 && <FileList title="Archivos seleccionados" names={files.map((file) => file.name)} />}
        {history.attachments.length > 0 && <FileList title="Archivos guardados" names={history.attachments.map((file) => file.name)} />}
        <AlertMessage message={errors.form} />
        <label className="mt-4 flex cursor-pointer items-center">
          <input type="radio" name="attach" checked={attaching} onChange={() => setAttaching(true)} className="custom-radio mr-2" />
          Adjuntar archivos
        </label>
        {attaching && (
          <div className="w-full px-8 py-4">
            {pending && files.length > 0 && (
              <div className="mb-4 flex items-center justify-center gap-1 text-primary">
                <Spinner className="text-lg! text-accent" />
                <p>Subiendo archivos...</p>
              </div>
            )}
            <input ref={input} type="file" multiple accept=".zip,.jpg,.jpeg,.png,.pdf" className="sr-only" onChange={(event) => setFiles([...(event.target.files ?? [])])} />
            <Button color="outline" className="w-full" onClick={() => input.current?.click()}>
              Seleccionar archivos
            </Button>
          </div>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <Button color="gray" onClick={onClose}>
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
    <div className="rounded-lg border border-gray bg-gray-50 p-4 shadow-inner">
      <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-secondary">
        <Icon name="folder" className="text-lg text-accent" />
        {title}
        <span className="text-xs font-normal text-gray-500">
          ({names.length} {names.length === 1 ? "archivo" : "archivos"})
        </span>
      </h3>
      <ul className="max-h-40 space-y-1 overflow-y-auto pr-1 text-sm text-gray-700">
        {names.map((name, index) => (
          <li key={index} className="flex items-center pl-3">
            <span className="mr-2 inline-block w-10 text-right text-gray-500">{String(index + 1).padStart(2, "0")}.</span>
            <span className="truncate">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
