import { ClipboardList, CloudUpload, FileStack, LayoutDashboard, ScanLine, Users, type LucideIcon } from "lucide-react";

import type { Role } from "./types";

export type NavItem = { label: string; href: string; icon: LucideIcon };

export const NAV_ITEMS: Record<Role, NavItem[]> = {
  admin: [
    { label: "Resumen", href: "/admin", icon: LayoutDashboard },
    { label: "Estudios", href: "/admin/studies", icon: ScanLine },
    { label: "Médicos", href: "/admin/doctors", icon: Users },
    { label: "Plantillas", href: "/admin/templates", icon: ClipboardList },
    { label: "Subir estudios", href: "/admin/upload-studies", icon: CloudUpload },
    { label: "Estado de lotes", href: "/admin/batch-studies/status", icon: FileStack },
  ],
  medico: [
    { label: "Resumen", href: "/doctor", icon: LayoutDashboard },
    { label: "Estudios", href: "/studies", icon: ScanLine },
  ],
};
