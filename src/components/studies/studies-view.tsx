"use client";

import { ArrowDown, ArrowUp, ChevronsUpDown, FileSpreadsheet, ScanLine, Trash2, UserPlus, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";

import { assignStudy, deleteStudies, getDeletionState, openHistory, openIncidences, sendBackForReview } from "@/app/actions/studies";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import type { MenuItem } from "@/components/ui/dropdown-menu";
import { EmptyState } from "@/components/ui/empty-state";
import { CHECKBOX } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import { HEAD_ROW, HEAD_TEXT } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { useAction } from "@/components/ui/use-action";
import { bulkAssignMessage, deletionQueuedMessage, deletionResult } from "@/lib/study-messages";
import { ITEMS_PER_PAGE_OPTIONS, studyQueryString, type SortField, type StudyQuery, type StudyStatus } from "@/lib/study";
import type { ClinicHistory, DoctorOption, Incidence, Role, StudyPage, StudyRow as Row } from "@/lib/types";

import { BulkAssignModal } from "./bulk-assign-modal";
import { HistoryModal } from "./history-modal";
import { IncidencesModal } from "./incidences-modal";
import { RejectModal } from "./reject-modal";
import { StudyFilters } from "./study-filters";
import { StudyRow } from "./study-row";

const POLL_MS = 4000;
const COLUMNS: Record<Role, string> = {
  admin: "md:grid-cols-[1.25rem_5.5rem_2.5rem_9rem_minmax(11rem,1.4fr)_minmax(8.5rem,1fr)_4.5rem_4.5rem_12rem_2.25rem]",
  medico: "md:grid-cols-[5.5rem_2.5rem_9rem_minmax(12rem,1.4fr)_minmax(9rem,1fr)_5.5rem_11rem_2.25rem]",
};

type Dialog =
  | { type: "delete" | "reassign" | "review" | "reject"; study: Row }
  | { type: "history"; study: Row; history: ClinicHistory }
  | { type: "incidences"; study: Row; items: Incidence[] }
  | { type: "bulk-delete" | "bulk-assign" };

type Props = { role: Role; query: StudyQuery; list: StudyPage; doctors: DoctorOption[] };

export function StudiesView({ role, query, list, doctors }: Props) {
  const isAdmin = role === "admin";
  const router = useRouter();
  const pathname = usePathname();
  const [navigating, startNavigation] = useTransition();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [selection, setSelection] = useState<ReadonlyMap<number, StudyStatus>>(new Map());
  const [reassigning, setReassigning] = useState<ReadonlySet<number>>(new Set());
  const [assigningId, setAssigningId] = useState<number | null>(null);
  const [pendingDeletions, setPendingDeletions] = useState<number[]>([]);
  const [exporting, setExporting] = useState(false);
  const row = useAction();
  const confirm = useAction();

  const close = () => {
    setDialog(null);
    confirm.clear();
  };

  function go(changes: Partial<StudyQuery>) {
    startNavigation(() => router.push(pathname + studyQueryString({ ...query, page: 1, ...changes })));
  }

  function sort(field: SortField) {
    const sortDirection = query.sortBy === field && query.sortDirection === "asc" ? "desc" : "asc";
    go({ sortBy: field, sortDirection });
  }

  // --- Selección: se conserva entre páginas y se vacía al cambiar los filtros.
  const selectable = list.rows.filter((study) => !study.isDeleting);
  const currentStatus = new Map(list.rows.map((study) => [study.id, study.status]));
  const selectedIds = [...selection.keys()];
  const assignable = selectedIds.filter((id) => (currentStatus.get(id) ?? selection.get(id)) === "unassigned");
  const selectedOnPage = selectable.filter((study) => selection.has(study.id)).length;
  const allSelected = selectable.length > 0 && selectedOnPage === selectable.length;

  function toggleRow(study: Row) {
    const next = new Map(selection);
    if (!next.delete(study.id)) next.set(study.id, study.status);
    setSelection(next);
  }

  function togglePage() {
    const next = new Map(selection);
    for (const study of selectable) {
      if (allSelected) next.delete(study.id);
      else next.set(study.id, study.status);
    }
    setSelection(next);
  }

  // --- Eliminación en segundo plano: se consulta hasta que terminan todas.
  const hasDeleting = isAdmin && (pendingDeletions.length > 0 || list.rows.some((study) => study.isDeleting));
  const polling = useRef<() => Promise<void>>(async () => undefined);
  useEffect(() => {
    polling.current = async () => {
      if (pendingDeletions.length) {
        const result = await getDeletionState(pendingDeletions).catch(() => null);
        if (!result?.ok || !result.data) return;
        if (!result.data.deleting) {
          const { type, message } = deletionResult(pendingDeletions.length, result.data.remaining);
          setPendingDeletions([]);
          toast(type, message);
        }
      }
      router.refresh();
    };
  });
  useEffect(() => {
    if (!hasDeleting) return;
    const timer = setInterval(() => void polling.current(), POLL_MS);
    return () => clearInterval(timer);
  }, [hasDeleting]);

  function remove(ids: number[]) {
    confirm.run(() => deleteStudies(ids), {
      onSuccess: (queued) => {
        const next = new Map(selection);
        ids.forEach((id) => next.delete(id));
        setSelection(next);
        close();
        if (!queued?.length) return;
        setPendingDeletions((current) => [...new Set([...current, ...queued])]);
        toast("info", deletionQueuedMessage(queued.length));
      },
    });
  }

  function assign(study: Row, doctorId: number) {
    setAssigningId(study.id);
    row.run(() => assignStudy(study.id, doctorId), {
      onSuccess: () => {
        setAssigningId(null);
        setReassigning((current) => new Set([...current].filter((id) => id !== study.id)));
      },
      onError: (errors) => {
        setAssigningId(null);
        toast("error", errors.form!);
      },
    });
  }

  async function exportList() {
    setExporting(true);
    try {
      const response = await fetch("/admin/studies/export" + studyQueryString({ ...query, page: 1 }));
      if (!response.ok) throw new Error();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(await response.blob());
      link.download = /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ?? "estudios.xlsx";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      toast("error", "No se pudo generar el archivo Excel. Volver a intentarlo en unos minutos.");
    } finally {
      setExporting(false);
    }
  }

  const showError = (errors: Record<string, string>) => toast("error", errors.form ?? Object.values(errors)[0]!);
  const showIncidences = (study: Row) =>
    row.run(() => openIncidences(study.id), { onSuccess: (items) => items && setDialog({ type: "incidences", study, items }), onError: showError });
  const showHistory = (study: Row) =>
    row.run(() => openHistory(study.id), { onSuccess: (history) => history && setDialog({ type: "history", study, history }), onError: showError });

  function menuFor(study: Row): MenuItem[] {
    const items: MenuItem[] = [{ label: "Incidencias", onSelect: () => showIncidences(study) }];
    if (!isAdmin) return items;
    if (study.status === "uninformed") items.push({ label: "Reasignar", onSelect: () => setDialog({ type: "reassign", study }) });
    if (study.status === "informed") items.push({ label: "Solicitar revisión", onSelect: () => setDialog({ type: "review", study }) });
    items.push({ label: "Eliminar", danger: true, onSelect: () => setDialog({ type: "delete", study }) });
    return items;
  }

  const headers: { label: string; sort?: SortField }[] = [
    { label: "Tiempo restante" },
    { label: "ID" },
    { label: "Fecha de subida", sort: "created_at" },
    { label: "Paciente", sort: "patient_name" },
    { label: "Tipo de estudio" },
    { label: isAdmin ? "Historia clínica" : "Imágenes" },
    { label: "Informe" },
    ...(isAdmin ? [{ label: "Médico" }] : []),
  ];
  const selectedCount = selectedIds.length;

  return (
    <Card>
      <StudyFilters
        key={`${query.status}-${query.doctorId}`}
        status={query.status}
        doctorId={query.doctorId}
        isAdmin={isAdmin}
        doctors={doctors}
        pending={navigating}
        onApply={(filters) => {
          setSelection(new Map());
          go(filters);
        }}
      />
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b px-4 py-2.5">
        {selectedCount > 0 ? (
          <div data-selection className="flex flex-wrap items-center gap-2">
            <span className="mr-1 whitespace-nowrap">
              <span className="font-semibold tabular-nums">{selectedCount}</span> {selectedCount === 1 ? "seleccionado" : "seleccionados"}
            </span>
            <Button variant="accent" size="sm" icon={UserPlus} onClick={() => setDialog({ type: "bulk-assign" })}>
              Asignar médico
            </Button>
            <Button variant="destructive" size="sm" icon={Trash2} onClick={() => setDialog({ type: "bulk-delete" })}>
              Eliminar
            </Button>
            <Button variant="ghost" size="sm" icon={X} onClick={() => setSelection(new Map())}>
              Quitar selección
            </Button>
          </div>
        ) : (
          <span data-total className="text-muted-foreground">
            <span className="font-semibold text-foreground tabular-nums">{list.total}</span> {list.total === 1 ? "estudio" : "estudios"}
          </span>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex items-center gap-2">
            <span className="whitespace-nowrap text-muted-foreground">Estudios por página:</span>
            <div className="w-18">
              <SelectDropdown<number>
                name="items-per-page"
                value={query.itemsPerPage}
                options={ITEMS_PER_PAGE_OPTIONS.map((option) => ({ value: option, label: String(option) }))}
                onChange={(itemsPerPage) => go({ itemsPerPage })}
              />
            </div>
          </div>
          {isAdmin && (
            <Button variant="outline" icon={FileSpreadsheet} loading={exporting} disabled={list.total === 0} onClick={exportList}>
              Exportar a Excel
            </Button>
          )}
        </div>
      </div>

      <div className={`scrollbar-soft overflow-x-auto transition-opacity ${navigating ? "opacity-60" : ""}`}>
        <div className={`flex min-h-10 items-center gap-4 px-4 py-2 md:grid md:min-w-max md:gap-3 ${HEAD_ROW} ${HEAD_TEXT} ${COLUMNS[role]}`}>
          {isAdmin && (
            <input
              type="checkbox"
              tabIndex={-1}
              data-select-page
              className={CHECKBOX}
              checked={allSelected}
              disabled={selectable.length === 0}
              ref={(node) => {
                if (node) node.indeterminate = selectedOnPage > 0 && !allSelected;
              }}
              onChange={togglePage}
            />
          )}
          {headers.map(({ label, sort: field }) => (
            <div key={label} className={`leading-tight ${field ? "" : "max-md:hidden"}`}>
              {field ? <SortHeader label={label} active={query.sortBy === field} direction={query.sortDirection} disabled={navigating} onClick={() => sort(field)} /> : label}
            </div>
          ))}
        </div>
        {list.rows.map((study) => (
          <StudyRow
            key={study.id}
            study={study}
            role={role}
            columns={COLUMNS[role]}
            doctors={doctors}
            selected={selection.has(study.id)}
            reassigning={reassigning.has(study.id)}
            assigning={assigningId === study.id}
            menu={menuFor(study)}
            onToggle={() => toggleRow(study)}
            onAssign={(doctorId) => assign(study, doctorId)}
            onHistory={() => showHistory(study)}
            onIncidences={() => showIncidences(study)}
            onReject={() => setDialog({ type: "reject", study })}
          />
        ))}
        {list.rows.length === 0 && <EmptyState icon={ScanLine} text="No hay estudios para mostrar." />}
      </div>

      <div className="flex flex-col items-center justify-between gap-3 border-t px-4 py-3 md:flex-row">
        <span className="text-muted-foreground tabular-nums">
          {list.rows.length} de {list.total} estudios
        </span>
        <Pagination page={list.page} lastPage={list.lastPage} onPage={(page) => go({ page })} />
      </div>

      {dialog?.type === "delete" && (
        <ConfirmModal danger title="¿Eliminar estudio?" confirmLabel="Eliminar" loading={confirm.pending} error={confirm.errors.form} onClose={close} onConfirm={() => remove([dialog.study.id])}>
          <p>El estudio y sus imágenes se eliminarán de forma permanente.</p>
        </ConfirmModal>
      )}
      {dialog?.type === "bulk-delete" && (
        <ConfirmModal
          danger
          title={selectedCount === 1 ? "¿Eliminar 1 estudio?" : `¿Eliminar ${selectedCount} estudios?`}
          confirmLabel="Eliminar"
          loading={confirm.pending}
          error={confirm.errors.form}
          onClose={close}
          onConfirm={() => remove(selectedIds)}
        >
          <p>
            {selectedCount === 1
              ? "El estudio seleccionado y sus imágenes se eliminarán de forma permanente."
              : `Los ${selectedCount} estudios seleccionados y sus imágenes se eliminarán de forma permanente.`}
          </p>
        </ConfirmModal>
      )}
      {dialog?.type === "bulk-assign" && (
        <BulkAssignModal
          selectedCount={selectedCount}
          assignable={assignable}
          doctors={doctors}
          onClose={close}
          onDone={({ assigned, failed }) => {
            setSelection(new Map(failed.map((id) => [id, "unassigned"])));
            close();
            const { type, message } = bulkAssignMessage(assigned, failed.length);
            toast(type, message);
          }}
        />
      )}
      {dialog?.type === "review" && (
        <ConfirmModal
          title="¿Solicitar revisión del informe?"
          confirmLabel="Solicitar revisión"
          loading={confirm.pending}
          error={confirm.errors.form}
          onClose={close}
          onConfirm={() => confirm.run(() => sendBackForReview(dialog.study.id), { onSuccess: close })}
        >
          <p>El estudio volverá al médico para que amplíe o aclare el informe.</p>
        </ConfirmModal>
      )}
      {dialog?.type === "reassign" && (
        <ConfirmModal
          title="¿Reasignar estudio?"
          confirmLabel="Reasignar"
          onClose={close}
          onConfirm={() => {
            setReassigning(new Set([...reassigning, dialog.study.id]));
            close();
          }}
        >
          <p>Se descartará el borrador del informe y se podrá asignar otro médico.</p>
        </ConfirmModal>
      )}
      {dialog?.type === "reject" && <RejectModal studyId={dialog.study.id} onClose={close} />}
      {dialog?.type === "history" && <HistoryModal studyId={dialog.study.id} patientName={dialog.study.patientName} history={dialog.history} onClose={close} />}
      {dialog?.type === "incidences" && <IncidencesModal studyId={dialog.study.id} patientName={isAdmin ? dialog.study.patientName : null} initial={dialog.items} onClose={close} />}
    </Card>
  );
}

function SortHeader({ label, active, direction, disabled, onClick }: { label: string; active: boolean; direction: "asc" | "desc"; disabled: boolean; onClick: () => void }) {
  const Arrow = !active ? ChevronsUpDown : direction === "asc" ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-1 rounded-md tracking-wider whitespace-nowrap uppercase transition-colors select-none hover:text-foreground max-md:min-h-9 ${active ? "text-foreground" : ""}`}
    >
      {label}
      <Arrow className="size-3.5 shrink-0" />
    </button>
  );
}
