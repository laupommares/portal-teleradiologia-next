"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { SelectDropdown, type SelectOption } from "@/components/ui/select-dropdown";
import type { StatusFilter } from "@/lib/study";
import type { DoctorOption } from "@/lib/types";

type Filters = { status: StatusFilter; doctorId: number | null };
type Props = Filters & { isAdmin: boolean; doctors: DoctorOption[]; pending: boolean; onApply: (filters: Filters) => void };

const STATUS_OPTIONS: (SelectOption<StatusFilter> & { adminOnly?: boolean })[] = [
  { value: "default", label: "Todos los estados", icon: "apps", color: "text-accent" },
  { value: "unassigned", label: "Sin asignar", icon: "error", color: "text-status-pink", adminOnly: true },
  { value: "uninformed", label: "Asignados", icon: "notification_important", color: "text-warning" },
  { value: "informed", label: "Informados", icon: "check_circle", color: "text-success" },
  { value: "rejected", label: "Rechazados", icon: "cancel", color: "text-error", adminOnly: true },
];

export function StudyFilters({ status: appliedStatus, doctorId: appliedDoctor, isAdmin, doctors, pending, onApply }: Props) {
  const [status, setStatus] = useState(appliedStatus);
  const [doctorId, setDoctorId] = useState(appliedDoctor);
  const hasFilters = status !== "default" || doctorId !== null;

  function clear() {
    setStatus("default");
    setDoctorId(null);
    onApply({ status: "default", doctorId: null });
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white px-6 py-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <div className="mr-1 flex shrink-0 items-center gap-2">
          <Icon name="tune" className="text-[20px]! text-accent" />
          <h2 className="text-base font-semibold text-secondary">Filtros</h2>
        </div>
        <div className="min-w-[11rem] max-w-xs flex-1">
          <SelectDropdown name="status" value={status} options={STATUS_OPTIONS.filter((option) => isAdmin || !option.adminOnly)} onChange={setStatus} />
        </div>
        {isAdmin && (
          <div className="min-w-[11rem] max-w-xs flex-1">
            <SelectDropdown<number | null>
              name="doctor"
              value={doctorId}
              options={[{ value: null, label: "Todos los médicos" }, ...doctors.map((doctor) => ({ value: doctor.id, label: doctor.name }))]}
              onChange={setDoctorId}
              icon="person"
              emptyText="Sin médicos"
            />
          </div>
        )}
        <div className="flex shrink-0 items-center gap-2">
          <Button icon="filter_alt" loading={pending} onClick={() => onApply({ status, doctorId })}>
            Filtrar
          </Button>
          <IconButton icon="filter_alt_off" label="Limpiar filtros" disabled={!hasFilters} onClick={clear} />
        </div>
      </div>
    </div>
  );
}
