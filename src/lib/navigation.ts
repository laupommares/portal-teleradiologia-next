import type { Role } from "./types";

export type NavItem = { label: string; href: string; icon: string };

export const NAV_ITEMS: Record<Role, NavItem[]> = {
  admin: [
    { label: "Resumen", href: "/admin", icon: "dashboard" },
    { label: "Estudios", href: "/admin/studies", icon: "medical_information" },
    { label: "Médicos", href: "/admin/doctors", icon: "group_add" },
    { label: "Plantillas", href: "/admin/templates", icon: "assignment_add" },
    { label: "Subir estudios", href: "/admin/upload-studies", icon: "cloud_upload" },
    { label: "Estado de lotes", href: "/admin/batch-studies/status", icon: "fact_check" },
  ],
  medico: [
    { label: "Resumen", href: "/doctor", icon: "dashboard" },
    { label: "Estudios", href: "/studies", icon: "medical_information" },
  ],
};
