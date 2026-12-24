import { Icon } from "@/components/ui/icon";

export const SECTIONS = {
  dashboard: { title: "Resumen", icon: "dashboard", subtitle: "Estado actual de los estudios" },
  studies: { title: "Estudios", icon: "medical_information", subtitle: "Listado y seguimiento de estudios médicos" },
  doctors: { title: "Médicos", icon: "group_add", subtitle: "Alta, edición y acceso de los médicos" },
  templates: { title: "Plantillas", icon: "assignment_add", subtitle: "Gestión de plantillas de informes" },
  upload: { title: "Subir estudios", icon: "cloud_upload", subtitle: "Subida de carpetas con estudios DICOM" },
  batches: { title: "Estado de lotes", icon: "fact_check", subtitle: "Procesamiento de los estudios subidos" },
  profile: { title: "Perfil", icon: "person", subtitle: "Datos de la cuenta y contraseña" },
  queues: { title: "Colas", icon: "dns", subtitle: "Tareas en segundo plano" },
};

export function SectionHeader({ section }: { section: keyof typeof SECTIONS }) {
  const { title, icon, subtitle } = SECTIONS[section];
  return (
    <div className="sticky left-0 right-0 top-0 z-30 mb-2 bg-background px-4 font-poppins">
      <div className="border-b border-gray sm:mx-4">
        <div className="mb-4 flex items-center space-x-4 pt-8">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent text-white shadow-sm">
            <Icon name={icon} className="text-xl" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-primary md:text-2xl">{title}</h1>
            <p className="text-sm text-secondary">{subtitle}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
