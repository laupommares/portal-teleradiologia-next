"use client";

import { Pencil, Plus, Trash2, Users } from "lucide-react";
import { useState, type SubmitEvent } from "react";

import { addDoctor, deleteDoctor, setDoctorActive, updateDoctor } from "@/app/actions/doctors";
import { SectionHeader } from "@/components/layout/section-header";
import { AlertMessage } from "@/components/ui/alert-message";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { EmptyState } from "@/components/ui/empty-state";
import { CHECKBOX, Field } from "@/components/ui/field";
import { IconButton } from "@/components/ui/icon-button";
import { Modal, MODAL_FOOTER } from "@/components/ui/modal";
import { HEAD_ROW, HEAD_TEXT, ROW } from "@/components/ui/table";
import { toast } from "@/components/ui/toast";
import { useAction } from "@/components/ui/use-action";
import { initials } from "@/lib/patient-name";
import type { DoctorRow } from "@/lib/types";

const COLUMNS = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-4 sm:grid-cols-[minmax(0,1fr)_8rem_5rem]";

export function DoctorsView({ doctors }: { doctors: DoctorRow[] }) {
  const [editing, setEditing] = useState<DoctorRow | "new" | null>(null);
  const [deleting, setDeleting] = useState<DoctorRow | null>(null);
  const toggle = useAction();
  const removal = useAction();

  function closeDelete() {
    setDeleting(null);
    removal.clear();
  }

  return (
    <>
      <SectionHeader
        section="doctors"
        action={
          <Button icon={Plus} onClick={() => setEditing("new")}>
            Agregar médico
          </Button>
        }
      />
      <Card>
        <div className={`${COLUMNS} ${HEAD_ROW} ${HEAD_TEXT} h-10 rounded-t-2xl max-sm:hidden`}>
          <span>Médico</span>
          <span>Estado</span>
          <span className="sr-only">Acciones</span>
        </div>
        {doctors.map((doctor) => (
          <div key={doctor.id} data-doctor={doctor.id} className={`${COLUMNS} ${ROW} border-b py-3 last:border-b-0`}>
            <div className="flex min-w-0 items-center gap-3 max-sm:col-span-2">
              <Avatar tone="muted" text={initials(doctor.firstName, doctor.lastName)} />
              <div className="min-w-0">
                <p className="truncate font-medium">
                  {doctor.firstName} {doctor.lastName}
                </p>
                <p className="truncate text-muted-foreground">{doctor.email}</p>
              </div>
            </div>
            <label className="flex min-h-9 cursor-pointer items-center gap-2 max-sm:pl-11">
              <input
                type="checkbox"
                className={CHECKBOX}
                checked={doctor.isActive}
                disabled={toggle.pending}
                onChange={() => toggle.run(() => setDoctorActive(doctor.id, !doctor.isActive), { onError: (errors) => toast("error", errors.form!) })}
              />
              <span className={doctor.isActive ? "" : "text-muted-foreground"}>{doctor.isActive ? "Activo" : "Inactivo"}</span>
            </label>
            <div className="flex items-center justify-end">
              <IconButton icon={Pencil} label="Editar" onClick={() => setEditing(doctor)} />
              <IconButton icon={Trash2} label="Eliminar" variant="destructive" onClick={() => setDeleting(doctor)} />
            </div>
          </div>
        ))}
        {doctors.length === 0 && <EmptyState icon={Users} text="No hay médicos." />}
      </Card>

      {editing && <DoctorModal doctor={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmModal
          danger
          title="¿Eliminar médico?"
          confirmLabel="Eliminar"
          loading={removal.pending}
          error={removal.errors.form}
          onClose={closeDelete}
          onConfirm={() => removal.run(() => deleteDoctor(deleting.id), { onSuccess: closeDelete })}
        >
          <p>El médico se eliminará de forma permanente y perderá el acceso.</p>
        </ConfirmModal>
      )}
    </>
  );
}

function DoctorModal({ doctor, onClose }: { doctor: DoctorRow | null; onClose: () => void }) {
  const { pending, errors, run } = useAction();
  const [form, setForm] = useState({ email: doctor?.email ?? "", firstName: doctor?.firstName ?? "", lastName: doctor?.lastName ?? "" });
  const bind = (name: keyof typeof form) => ({
    name,
    value: form[name],
    error: errors[name],
    onChange: (event: { target: { value: string } }) => setForm({ ...form, [name]: event.target.value }),
  });

  function submit(event: SubmitEvent) {
    event.preventDefault();
    run(() => (doctor ? updateDoctor(doctor.id, form) : addDoctor(form)), { onSuccess: onClose });
  }

  return (
    <Modal
      size="lg"
      title={doctor ? "Editar médico" : "Agregar médico"}
      subtitle={doctor ? undefined : "Se enviará un correo electrónico al médico con los datos de acceso."}
      onClose={onClose}
    >
      <form noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Correo electrónico" type="email" {...bind("email")} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" {...bind("firstName")} />
          <Field label="Apellido" {...bind("lastName")} />
        </div>
        <AlertMessage message={errors.form} />
        <div className={`mt-2 ${MODAL_FOOTER}`}>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" loading={pending}>
            {doctor ? "Guardar cambios" : "Agregar"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
