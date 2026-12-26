"use client";

import { FileText, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";

import { deleteTemplate } from "@/app/actions/templates";
import { SectionHeader } from "@/components/layout/section-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { IconButton } from "@/components/ui/icon-button";
import { HEAD_ROW, HEAD_TEXT, ROW } from "@/components/ui/table";
import { useAction } from "@/components/ui/use-action";
import type { TemplateSummary } from "@/lib/types";

export function TemplatesView({ templates }: { templates: TemplateSummary[] }) {
  const [deleting, setDeleting] = useState<number | null>(null);
  const { pending, errors, run, clear } = useAction();

  function close() {
    setDeleting(null);
    clear();
  }

  return (
    <>
      <SectionHeader
        section="templates"
        action={
          <Button href="/admin/templates/create" icon={Plus}>
            Nueva plantilla
          </Button>
        }
      />
      <Card>
        <div className={`flex h-10 items-center rounded-t-2xl px-4 ${HEAD_ROW} ${HEAD_TEXT}`}>Nombre</div>
        {templates.map((template) => (
          <div key={template.id} data-template={template.id} className={`flex items-center gap-4 border-b px-4 py-2 last:border-b-0 ${ROW}`}>
            <span className="min-w-0 flex-1 truncate font-medium">{template.name}</span>
            <div className="flex items-center">
              <IconButton href={`/admin/templates/edit/${template.id}`} icon={Pencil} label="Editar" />
              <IconButton icon={Trash2} label="Eliminar" variant="destructive" onClick={() => setDeleting(template.id)} />
            </div>
          </div>
        ))}
        {templates.length === 0 && <EmptyState icon={FileText} text="No hay plantillas." />}
      </Card>
      {deleting !== null && (
        <ConfirmModal
          danger
          title="¿Eliminar plantilla?"
          confirmLabel="Eliminar"
          loading={pending}
          error={errors.form}
          onClose={close}
          onConfirm={() => run(() => deleteTemplate(deleting), { onSuccess: close })}
        >
          <p>La plantilla se eliminará de forma permanente.</p>
        </ConfirmModal>
      )}
    </>
  );
}
