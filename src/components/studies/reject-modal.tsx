"use client";

import { useState } from "react";

import { rejectStudy } from "@/app/actions/studies";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { TEXTAREA } from "@/components/ui/field";
import { Modal } from "@/components/ui/modal";
import { useAction } from "@/components/ui/use-action";

export function RejectModal({ studyId, onClose }: { studyId: number; onClose: () => void }) {
  const [reason, setReason] = useState("");
  const { pending, errors, run } = useAction();
  return (
    <Modal
      title="¿Rechazar estudio?"
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="destructive" loading={pending} onClick={() => run(() => rejectStudy(studyId, reason), { onSuccess: onClose })}>
            Rechazar
          </Button>
        </>
      }
    >
      <p className="text-muted-foreground">El rechazo no se puede deshacer. El motivo queda registrado como incidencia del estudio.</p>
      <textarea
        name="reason"
        rows={3}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        className={`mt-4 ${TEXTAREA}`}
        placeholder="Motivo del rechazo"
      />
      <AlertMessage message={errors.form} className="mt-1" />
    </Modal>
  );
}
