"use client";

import { UserRound } from "lucide-react";
import { useState } from "react";

import { bulkAssignStudies } from "@/app/actions/studies";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { LABEL } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { SelectDropdown } from "@/components/ui/select-dropdown";
import { useAction } from "@/components/ui/use-action";
import type { DoctorOption } from "@/lib/types";

type Props = {
  selectedCount: number;
  assignable: number[];
  doctors: DoctorOption[];
  onDone: (result: { assigned: number; failed: number[] }) => void;
  onClose: () => void;
};

export function BulkAssignModal({ selectedCount, assignable, doctors, onDone, onClose }: Props) {
  const [doctorId, setDoctorId] = useState<number | null>(null);
  const { pending, errors, run } = useAction();
  const count = assignable.length;
  const skipped = selectedCount - count;

  return (
    <Modal
      title={count === 1 ? "Asignar 1 estudio" : `Asignar ${count} estudios`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          {count > 0 && (
            <Button loading={pending} onClick={() => run(() => bulkAssignStudies(assignable, doctorId), { onSuccess: (result) => result && onDone(result) })}>
              Asignar
            </Button>
          )}
        </>
      }
    >
      {count === 0 ? (
        <AlertMessage type="info" message="Los estudios seleccionados ya tienen médico. Solo se pueden asignar estudios sin asignar." />
      ) : (
        <>
          <label className={`mb-2 ${LABEL}`}>Médico</label>
          <SelectDropdown name="bulk-doctor" value={doctorId} options={doctors.map((doctor) => ({ value: doctor.id, label: doctor.name }))} onChange={setDoctorId} icon={UserRound} emptyText="Sin médicos" />
          <AlertMessage message={errors.doctorId} className="mt-2" />
          {skipped > 0 && (
            <AlertMessage
              type="info"
              className="mt-4"
              message={
                skipped === 1
                  ? `1 de los ${selectedCount} estudios seleccionados ya tiene médico y no se modifica.`
                  : `${skipped} de los ${selectedCount} estudios seleccionados ya tienen médico y no se modifican.`
              }
            />
          )}
          <AlertMessage message={errors.form} className="mt-4" />
        </>
      )}
    </Modal>
  );
}
