"use client";

import { FileDown, FileText, Lock, Monitor, Paperclip, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { finalizeReport, saveDraft } from "@/app/actions/reports";
import { BackLink } from "@/components/layout/back-link";
import { PageHeader } from "@/components/layout/section-header";
import { openViewer } from "@/components/studies/open-viewer";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/ui/confirm-modal";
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
    <>
      <div className="flex flex-col gap-2">
        <BackLink href="/studies">Estudios</BackLink>
        <PageHeader
          title="Informe del estudio"
          action={
            <div className="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap">
              <Button file href={`/study/${study.id}/report/pdf?download=1`} variant="surface" icon={FileDown} disabled={!study.hasDraft}>
                Descargar PDF
              </Button>
              <Button variant="surface" icon={Monitor} onClick={() => openViewer(study.id)}>
                Ver imágenes
              </Button>
              <Button variant="surface" icon={Save} loading={draft.pending} onClick={save}>
                Guardar borrador
              </Button>
              <Button icon={Lock} onClick={() => validate() && setConfirming(true)}>
                Finalizar informe
              </Button>
            </div>
          }
        />
      </div>

      <div className="flex flex-col-reverse gap-6 lg:grid lg:grid-cols-3 lg:items-start">
        <Card className="flex flex-col gap-4 p-4 sm:p-6 lg:col-span-2">
          <h2 className="text-base font-semibold">Redactar informe</h2>
          <SelectDropdown<number | null>
            name="template"
            value={null}
            options={templates.map((template) => ({ value: template.id, label: template.name }))}
            onChange={applyTemplate}
            icon={FileText}
            placeholder="Seleccionar plantilla"
            emptyText="Sin plantillas"
          />
          <RichEditor initialValue={loaded.html} version={loaded.version} onChange={setContent} className="min-h-96! flex-1" />
          <AlertMessage message={contentError} />
        </Card>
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
          <p>Una vez finalizado, el informe no podrá modificarse. Revisar que la información sea correcta antes de continuar.</p>
        </ConfirmModal>
      )}
    </>
  );
}

function StudyPanel({ study }: { study: ReportStudy }) {
  const patient = [
    ["Nombre y apellido", study.patientName],
    ["Fecha de nacimiento", study.birthDate],
    ["Sexo", study.sex],
  ];
  return (
    <Card className="divide-y">
      <section className="p-4 sm:p-6">
        <h2 className="mb-3 text-base font-semibold">Paciente</h2>
        <dl className="flex flex-col gap-3">
          {patient.map(([label, value]) => (
            <div key={label}>
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="font-medium break-words">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="p-4 sm:p-6">
        <h2 className="mb-3 text-base font-semibold">Historia clínica</h2>
        <p className="break-words whitespace-pre-line">{study.history}</p>
        {study.attachments.length > 0 && (
          <ul className="mt-3 flex flex-col gap-1">
            {study.attachments.map((file) => (
              <li key={file.id}>
                <a
                  target="_blank"
                  rel="noopener"
                  href={`/study/${study.id}/attachments/${file.id}`}
                  className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-md font-medium text-accent-foreground underline-offset-4 hover:underline"
                >
                  <Paperclip className="size-3.5 shrink-0" />
                  <span className="truncate">{file.name}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="p-4 sm:p-6">
        <h2 className="mb-3 text-base font-semibold">Incidencias del estudio</h2>
        <div className="scrollbar-soft flex max-h-52 flex-col divide-y overflow-y-auto">
          {study.incidences.map((incidence) => (
            <div key={incidence.id} className="py-3 first:pt-0 last:pb-0">
              <p className="font-medium">{incidence.userName}</p>
              <p className="break-words whitespace-pre-line">{incidence.message}</p>
              <p className="mt-0.5 text-xs text-muted-foreground">{incidence.createdAt}</p>
            </div>
          ))}
          {study.incidences.length === 0 && <p className="text-muted-foreground">Sin incidencias</p>}
        </div>
      </section>
    </Card>
  );
}
