"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { DropdownMenu, type MenuItem } from "@/components/ui/dropdown-menu";
import { Icon, Spinner } from "@/components/ui/icon";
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
  const tone = selected ? "bg-accent-soft text-primary" : "bg-gray-50 text-secondary hover:bg-white hover:text-primary";
  return (
    <div
      data-study={study.id}
      data-status={study.status}
      inert={study.isDeleting}
      className={`grid min-w-max items-center gap-1 border-b border-gray p-2 ${columns} ${tone} ${study.isDeleting ? "opacity-50" : ""}`}
    >
      {isAdmin && (
        <Cell>
          {study.isDeleting ? <Spinner className="text-[18px]! text-error" /> : <input type="checkbox" tabIndex={-1} className="custom-checkbox" checked={selected} onChange={onToggle} />}
        </Cell>
      )}
      <Cell>{study.remaining}</Cell>
      <Cell>{study.id}</Cell>
      <Cell>{study.createdAt}</Cell>
      <div className="flex w-full min-w-0 items-center gap-2 pr-2">
        <span className="truncate">{study.patientName}</span>
        {study.incidences > 0 && (
          <button
            type="button"
            disabled={selected}
            onClick={onIncidences}
            className="group relative inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-warning-soft pl-1.5 pr-2 text-xs font-semibold text-primary transition-colors duration-200 hover:bg-warning/30 disabled:cursor-default disabled:hover:bg-warning-soft"
          >
            <Icon name="report_problem" className="text-[16px]! text-warning-hover" />
            {study.incidences}
            {!selected && <span className="tooltip z-[9999] font-normal">{incidencesLabel(study.incidences)}</span>}
          </button>
        )}
      </div>
      <div className="flex items-center justify-center gap-2 text-center">
        <span className="block max-w-[220px] truncate">{study.type}</span>
        {study.extraStudies > 0 && <span className="shrink-0 rounded bg-accent-soft px-1 text-xs font-semibold text-accent">+{study.extraStudies}</span>}
      </div>

      {isAdmin ? (
        <>
          <Cell>
            <IconButton icon={study.hasHistory ? "edit" : "add"} label={study.hasHistory ? "Editar" : "Agregar"} variant="bare" size="auto" disabled={selected} onClick={onHistory} />
          </Cell>
          <Cell>
            {study.status === "informed" ? (
              <IconButton icon="picture_as_pdf" label="Ver informe" variant="bare" size="auto" newTab disabled={selected} href={`/study/${study.id}/report/pdf`} />
            ) : (
              <span className="text-accent">-</span>
            )}
          </Cell>
          <Cell>
            {study.doctorName && !reassigning ? (
              <span className="text-center">{study.doctorName}</span>
            ) : assigning ? (
              <div className="flex items-center justify-center gap-1 p-2">
                <Spinner className="text-accent" />
                <span className="text-sm text-secondary">Asignando...</span>
              </div>
            ) : (
              <div className="w-full">
                <SelectDropdown<number>
                  name={`doctor-${study.id}`}
                  value={null}
                  options={doctors.map((doctor) => ({ value: doctor.id, label: doctor.name }))}
                  onChange={onAssign}
                  icon="person"
                  placeholder={study.doctorName ?? "Seleccionar"}
                  emptyText="Sin médicos"
                  disabled={selected}
                />
              </div>
            )}
          </Cell>
        </>
      ) : (
        <>
          <Cell>
            <IconButton icon="desktop_mac" label="Ver imágenes" variant="bare" size="auto" onClick={() => openViewer(study.id)} />
          </Cell>
          <Cell>
            {study.status === "uninformed" ? (
              <div className="flex gap-2">
                <button type="button" onClick={onReject} className="group relative cursor-pointer">
                  <Icon name="block" className="text-warning hover:text-warning-hover" />
                  <span className="tooltip">Rechazar</span>
                </button>
                <Link href={`/reports/create/${study.id}`} className="group relative">
                  <Icon name="description" className="text-accent hover:text-hover" />
                  <span className="tooltip">Informar</span>
                </Link>
              </div>
            ) : (
              <IconButton icon="picture_as_pdf" label="Ver informe" variant="bare" size="auto" newTab href={`/study/${study.id}/report/pdf`} />
            )}
          </Cell>
        </>
      )}
      <div className="flex w-[48px] justify-center">
        <DropdownMenu items={menu} disabled={selected} />
      </div>
    </div>
  );
}

function Cell({ children }: { children: ReactNode }) {
  return <div className="flex min-w-0 justify-center">{children}</div>;
}
