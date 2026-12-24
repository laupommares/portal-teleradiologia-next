"use client";

import { useState } from "react";

import { deleteTemplate } from "@/app/actions/templates";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { useAction } from "@/components/ui/use-action";
import type { TemplateSummary } from "@/lib/types";

const COLUMNS = "grid w-max grid-cols-[780px_160px] gap-2 border-b border-gray px-8";

export function TemplatesView({ templates }: { templates: TemplateSummary[] }) {
  const [deleting, setDeleting] = useState<number | null>(null);
  const { pending, errors, run, clear } = useAction();

  function close() {
    setDeleting(null);
    clear();
  }

  return (
    <div className="mx-4 my-4 md:mx-8">
      <Button href="/admin/templates/create" className="mb-8">
        Nueva plantilla
      </Button>
      <div className="w-full overflow-x-auto pb-8">
        <div className={`${COLUMNS} rounded-t-lg bg-white/75 py-4 text-sm font-semibold text-primary`}>
          <div className="flex items-center">Nombre</div>
          <div className="flex justify-center">
            <Icon name="settings" className="text-accent" />
          </div>
        </div>
        {templates.map((template) => (
          <div key={template.id} data-template={template.id} className={`${COLUMNS} items-center bg-gray-50 py-3 font-sans text-secondary hover:bg-white hover:text-primary`}>
            <div className="truncate">{template.name}</div>
            <div className="flex items-center justify-center gap-2">
              <IconButton href={`/admin/templates/edit/${template.id}`} icon="edit" label="Editar" variant="bare" size="auto" />
              <IconButton icon="delete" label="Eliminar" variant="bare" size="auto" onClick={() => setDeleting(template.id)} />
            </div>
          </div>
        ))}
        {templates.length === 0 && (
          <div className={`${COLUMNS} rounded-b-lg bg-gray-50 py-12`}>
            <div className="col-span-2 flex flex-col items-center justify-center text-center">
              <Icon name="description" className="mb-3 text-5xl! text-gray-300" />
              <p className="text-sm italic text-gray-500">No hay plantillas.</p>
            </div>
          </div>
        )}
      </div>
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
    </div>
  );
}
