"use client";

import { Ban, Clock, FilePenLine, FileText, Loader2, Monitor, Plus, TriangleAlert, UserRound } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { DropdownMenu, type MenuItem } from "@/components/ui/dropdown-menu";
import { CHECKBOX } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import { incidencesLabel } from "@/lib/study";
import type { DoctorOption, Role, StudyRow as Row } from "@/lib/types";

import { openViewer } from "./open-viewer";

type Props = {
  study: Row;
  role: Role;
  columns: string;
  doctors: DoctorOption[];
  selected: boolean;
  reassigning: boolean;
  assigning: boolean;
  menu: MenuItem[];
  onToggle: () => void;
  onAssign: (doctorId: number) => void;
  onHistory: () => void;
  onIncidences: () => void;
  onReject: () => void;
};

export function StudyRow({ study, role, columns, doctors, selected, reassigning, assigning, menu, onToggle, onAssign, onHistory, onIncidences, onReject }: Props) {
  const isAdmin = role === "admin";
  return (
    <div
      data-study={study.id}
      data-status={study.status}
      inert={study.isDeleting}
      className={`grid items-center gap-x-3 gap-y-1.5 border-b px-4 py-2.5 transition-colors last:border-b-0 md:min-w-max md:gap-3 md:py-2 ${isAdmin ? "max-md:grid-cols-[auto_minmax(0,1fr)_auto]" : "max-md:grid-cols-[minmax(0,1fr)_auto]"} ${columns} ${selected ? "bg-accent" : "hover:bg-muted/50"} ${study.isDeleting ? "opacity-50" : ""}`}
    >
      {isAdmin &&
        (study.isDeleting ? (
          <Loader2 className="size-4 animate-spin text-destructive" />
        ) : (
          <input type="checkbox" tabIndex={-1} className={CHECKBOX} checked={selected} onChange={onToggle} />
        ))}
      {/* En el celular cada grupo es una línea; en la tabla, `contents` reparte sus celdas en columnas. */}
      <div className="flex flex-wrap items-center gap-x-3 text-muted-foreground tabular-nums max-md:order-3 max-md:col-span-full md:contents">
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Clock className="size-3.5 md:hidden" />
          {study.remaining}
        </span>
        <span>
          <span className="md:hidden">ID </span>
          {study.id}
        </span>
        <span className="whitespace-nowrap">{study.createdAt}</span>
      </div>
      <div className="flex min-w-0 items-center gap-2 max-md:order-1">
        <span className="truncate font-medium">{study.patientName}</span>
        {study.incidences > 0 && (
          <button
            type="button"
            disabled={selected}
            onClick={onIncidences}
            data-tone="amarillo"
            className="group relative inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-tone px-2 text-xs font-semibold text-tone-ink transition-colors hover:bg-tone-border/60 disabled:cursor-default"
          >
            <TriangleAlert className="size-3.5" />
            {study.incidences}
            {!selected && <span className="tooltip bottom-full left-1/2 mb-1.5 -translate-x-1/2">{incidencesLabel(study.incidences)}</span>}
          </button>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-2 max-md:order-3 max-md:col-span-full">
        <span className="truncate">{study.type}</span>
        {study.extraStudies > 0 && <span className="shrink-0 rounded-full bg-accent px-1.5 text-xs font-semibold text-accent-foreground">+{study.extraStudies}</span>}
      </div>

      <div className="flex items-center gap-1 max-md:order-4 max-md:col-span-full md:contents">
        {isAdmin ? (
          <>
            <Cell>
              <IconButton icon={study.hasHistory ? FilePenLine : Plus} label={study.hasHistory ? "Editar" : "Agregar"} disabled={selected} onClick={onHistory} />
            </Cell>
            <Cell>
              {study.status === "informed" ? (
                <IconButton icon={FileText} label="Ver informe" newTab disabled={selected} href={`/study/${study.id}/report/pdf`} />
              ) : (
                <span className="px-3 text-muted-foreground">-</span>
              )}
            </Cell>
            <div className="min-w-0 max-md:ml-auto max-md:w-48">
              {study.doctorName && !reassigning ? (
                <span className="block truncate max-md:text-right">{study.doctorName}</span>
              ) : assigning ? (
                <span className="flex h-9 items-center gap-1.5 text-muted-foreground">
                  <Loader2 className="size-4 animate-spin" />
                  Asignando...
                </span>
              ) : (
                <SelectDropdown<number>
                  name={`doctor-${study.id}`}
                  value={null}
                  options={doctors.map((doctor) => ({ value: doctor.id, label: doctor.name }))}
                  onChange={onAssign}
                  icon={UserRound}
                  placeholder={study.doctorName ?? "Seleccionar"}
                  emptyText="Sin médicos"
                  disabled={selected}
                />
              )}
            </div>
          </>
        ) : (
          <>
            <Cell>
              <IconButton icon={Monitor} label="Ver imágenes" onClick={() => openViewer(study.id)} />
            </Cell>
            <Cell>
              {study.status === "uninformed" ? (
                <>
                  <Button variant="accent" size="sm" href={`/reports/create/${study.id}`}>
                    Informar
                  </Button>
                  <IconButton icon={Ban} label="Rechazar" variant="destructive" onClick={onReject} />
                </>
              ) : (
                <IconButton icon={FileText} label="Ver informe" newTab href={`/study/${study.id}/report/pdf`} />
              )}
            </Cell>
          </>
        )}
      </div>
      <div className="max-md:order-2 max-md:-mr-3">
        <DropdownMenu items={menu} disabled={selected} />
      </div>
    </div>
  );
}

/** El margen alinea el dibujo del ícono, y no su área táctil, con el encabezado. */
function Cell({ children }: { children: ReactNode }) {
  return <div className="-ml-2.5 flex items-center gap-1">{children}</div>;
}
