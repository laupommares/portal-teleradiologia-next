import type { ReactNode } from "react";

import { AlertMessage } from "./alert-message";
import { Button } from "./button";
import { Modal } from "./modal";

type Props = {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  loading?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmModal({ title, children, confirmLabel, danger = false, loading, error, onConfirm, onClose }: Props) {
  return (
    <Modal
      size="sm"
      title={title}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant={danger ? "destructive" : "primary"} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-muted-foreground">{children}</div>
      <AlertMessage message={error} className="mt-4" />
    </Modal>
  );
}
