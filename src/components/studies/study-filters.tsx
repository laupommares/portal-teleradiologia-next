"use client";

import { Filter, FilterX, LayoutGrid, UserRound } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { SelectDropdown, type SelectOption } from "@/components/ui/select-dropdown";
import type { StatusFilter } from "@/lib/study";
import type { DoctorOption } from "@/lib/types";

import { STATUS_STYLE } from "./status-style";

type Filters = { status: StatusFilter; doctorId: number | null };
type Props = Filters & { isAdmin: boolean; doctors: DoctorOption[]; pending: boolean; onApply: (filters: Filters) => void };

const STATUS_OPTIONS: (SelectOption<StatusFilter> & { adminOnly?: boolean })[] = [
  { value: "default", label: "Todos los estados", icon: LayoutGrid },
  { value: "unassigned", label: "Sin asignar", ...STATUS_STYLE.unassigned, adminOnly: true },
  { value: "uninformed", label: "Asignados", ...STATUS_STYLE.uninformed },
  { value: "informed", label: "Informados", ...STATUS_STYLE.informed },
  { value: "rejected", label: "Rechazados", ...STATUS_STYLE.rejected, adminOnly: true },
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
    <div className="flex flex-wrap items-center gap-2 border-b p-4">
      <div className="w-full sm:w-56">
        <SelectDropdown name="status" value={status} options={STATUS_OPTIONS.filter((option) => isAdmin || !option.adminOnly)} onChange={setStatus} />
      </div>
      {isAdmin && (
        <div className="w-full sm:w-56">
          <SelectDropdown<number | null>
            name="doctor"
            value={doctorId}
            options={[{ value: null, label: "Todos los médicos" }, ...doctors.map((doctor) => ({ value: doctor.id, label: doctor.name }))]}
            onChange={setDoctorId}
            icon={UserRound}
            emptyText="Sin médicos"
          />
        </div>
      )}
      <div className="flex shrink-0 items-center gap-2">
        <Button icon={Filter} loading={pending} onClick={() => onApply({ status, doctorId })}>
          Filtrar
        </Button>
        <IconButton icon={FilterX} label="Limpiar filtros" variant="outline" disabled={!hasFilters} onClick={clear} />
      </div>
    </div>
  );
}
