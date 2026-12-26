import type { ReactNode } from "react";

export const SECTIONS = {
  dashboard: { title: "Resumen", subtitle: "Estado actual de los estudios" },
  studies: { title: "Estudios", subtitle: "Listado y seguimiento de estudios médicos" },
  doctors: { title: "Médicos", subtitle: "Alta, edición y acceso de los médicos" },
  templates: { title: "Plantillas", subtitle: "Gestión de plantillas de informes" },
  upload: { title: "Subir estudios", subtitle: "Subida de carpetas con estudios DICOM" },
  batches: { title: "Estado de lotes", subtitle: "Procesamiento de los estudios subidos" },
  profile: { title: "Perfil", subtitle: "Datos de la cuenta y contraseña" },
  queues: { title: "Colas", subtitle: "Tareas en segundo plano" },
};

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionHeader({ section, action }: { section: keyof typeof SECTIONS; action?: ReactNode }) {
  return <PageHeader {...SECTIONS[section]} action={action} />;
}
