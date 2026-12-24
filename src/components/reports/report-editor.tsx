"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { finalizeReport, saveDraft } from "@/app/actions/reports";
import { openViewer } from "@/components/studies/open-viewer";
import { AlertMessage } from "@/components/ui/alert-message";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { RichEditor } from "@/components/ui/rich-editor";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import { useAction } from "@/components/ui/use-action";
import { reportError } from "@/lib/report";
import type { ReportStudy, Template } from "@/lib/types";

export function ReportEditor({ study, templates }: { study: ReportStudy; templates: Template[] }) {
  const router = useRouter();
  const [content, setContent] = useState(study.content);
  const [loaded, setLoaded] = useState({ html: study.content, version: 0 });
  const [confirming, setConfirming] = useState(false);
  const [contentError, setContentError] = useState<string | null>(null);
  const draft = useAction();
  const final = useAction();

  function applyTemplate(id: number | null) {
    const template = templates.find((item) => item.id === id);
    if (!template) return;
    setContent(template.content);
    setLoaded(({ version }) => ({ html: template.content, version: version + 1 }));
  }

  function validate() {
    const error = reportError(content);
    setContentError(error);
    return !error;
  }

  function save() {
    if (!validate()) return;
    draft.run(() => saveDraft(study.id, content), { onError: (errors) => setContentError(errors.content ?? errors.form ?? null) });
  }

  return (
    <div className="flex min-h-full flex-col px-4 pb-8 font-sans text-primary">
      <div className="mx-4 mt-6 border-l-4 border-accent pl-4 lg:mx-8">
        <div className="mb-1 flex items-center space-x-2 text-sm text-secondary">
          <Link href="/studies" className="hover:underline">
            Estudios
          </Link>
          <span>/</span>
          <span className="font-medium">Informe</span>
        </div>
        <h2 className="text-2xl font-semibold leading-tight tracking-tight">Informe del estudio</h2>
      </div>

      <div className="mx-4 flex gap-8 py-4 lg:mx-8 lg:py-8">
        <div className="flex gap-2">
          <IconButton href={`/study/${study.id}/report/pdf?download=1`} icon="picture_as_pdf" label="Descargar PDF" variant="solid" disabled={!study.hasDraft} />
          <IconButton icon="desktop_mac" label="Ver imágenes" variant="solid" onClick={() => openViewer(study.id)} />
        </div>
        <div className="flex gap-2">
          <IconButton icon="save" label="Guardar borrador" variant="solid" loading={draft.pending} onClick={save} />
          <IconButton icon="lock" label="Finalizar informe" variant="solid" onClick={() => validate() && setConfirming(true)} />
        </div>
      </div>

      <div className="mx-4 flex flex-1 flex-col-reverse justify-end gap-4 lg:mx-8 lg:grid lg:grid-cols-3">
        <div className="col-span-2 flex flex-col gap-4 rounded border border-gray bg-white p-4 shadow">
          <h2 className="text-xl font-semibold">Redactar informe</h2>
          <SelectDropdown<number | null>
            name="template"
            value={null}
            options={templates.map((template) => ({ value: template.id, label: template.name }))}
            onChange={applyTemplate}
            icon="description"
            placeholder="Seleccionar plantilla"
            emptyText="Sin plantillas"
          />
          <RichEditor initialValue={loaded.html} version={loaded.version} onChange={setContent} className="min-h-96 flex-1" />
          <AlertMessage message={contentError} />
        </div>
        <StudyPanel study={study} />
      </div>

      {confirming && (
        <ConfirmModal
          title="¿Finalizar informe?"
          confirmLabel="Finalizar informe"
          loading={final.pending}
          error={final.errors.form ?? final.errors.content}
          onClose={() => setConfirming(false)}
          onConfirm={() => final.run(() => finalizeReport(study.id, content), { onSuccess: () => router.push("/studies") })}
        >
          <p className="text-secondary">Una vez finalizado, el informe no podrá modificarse. Revisar que la información sea correcta antes de continuar.</p>
        </ConfirmModal>
      )}
    </div>
  );
}

function StudyPanel({ study }: { study: ReportStudy }) {
  const patient = [
    ["Nombre y apellido", study.patientName],
    ["Fecha de nacimiento", study.birthDate],
    ["Sexo", study.sex],
  ];
  return (
    <div className="rounded-3xl border border-gray bg-white shadow">
      <div className="flex h-10 items-center justify-center gap-2 rounded-t-3xl bg-accent lg:h-20">
        <Icon name="info" className="text-white" />
        <h2 className="font-bold text-white">Datos del estudio</h2>
      </div>
      <div className="p-4 lg:p-6">
        <h3 className="px-4 pb-4 text-base font-bold text-accent">Paciente</h3>
        <div className="flex md:flex-col md:gap-4">
          <div className="px-4 max-md:border-r max-md:border-gray">
            {patient.map(([label, value]) => (
              <div key={label} className="flex flex-col">
                <span className="font-semibold">{label}</span>
                <span className="text-secondary">{value}</span>
              </div>
            ))}
          </div>
          <div className="min-w-0 px-4">
            <hr className="border-gray pb-4 max-md:hidden" />
            <div className="mb-4 flex flex-col">
              <h3 className="text-base font-bold text-accent">Historia clínica</h3>
              <span className="whitespace-pre-line break-words text-secondary">{study.history}</span>
              <ul className="list-inside list-disc">
                {study.attachments.map((file) => (
                  <li key={file.id} className="break-words text-accent">
                    <a target="_blank" rel="noopener" href={`/study/${study.id}/attachments/${file.id}`} className="hover:underline">
                      {file.name}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col text-base">
              <span className="font-bold text-accent">Incidencias del estudio</span>
              <div className="flex max-h-52 flex-col gap-3 overflow-y-auto pr-1">
                {study.incidences.map((incidence) => (
                  <div key={incidence.id} className="border-b border-gray-200 pb-2 text-sm leading-snug text-primary">
                    <div className="font-semibold">{incidence.userName}</div>
                    <div className="mt-0.5 whitespace-pre-line break-words text-secondary">{incidence.message}</div>
                    <div className="mt-1 text-xs text-gray-500">{incidence.createdAt}</div>
                  </div>
                ))}
                {study.incidences.length === 0 && <span className="text-secondary">Sin incidencias</span>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
