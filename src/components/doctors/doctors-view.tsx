"use client";

import { useState, type SubmitEvent } from "react";

import { addDoctor, deleteDoctor, setDoctorActive, updateDoctor } from "@/app/actions/doctors";
import { AlertMessage } from "@/components/ui/alert-message";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/confirm-modal";
import { Field } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { IconButton } from "@/components/ui/icon-button";
import { Modal } from "@/components/ui/modal";
import { toast } from "@/components/ui/toast";
import { useAction } from "@/components/ui/use-action";
import type { DoctorRow } from "@/lib/types";

const COLUMNS = "grid w-max grid-cols-[240px_minmax(280px,1fr)_220px_160px] gap-2 px-4 border-b border-gray";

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
    <div className="mx-4 my-4 md:mx-8">
      <div className="max-w-[1140px] text-sm text-primary">
        <Button onClick={() => setEditing("new")} className="mb-8">
          Agregar médico
        </Button>
        <div className="overflow-x-auto pb-8">
          <div className={`${COLUMNS} rounded-t-lg bg-white/75 py-4 text-sm font-semibold text-primary`}>
            <div className="flex items-center">Correo electrónico</div>
            <div className="flex items-center">Nombre</div>
            <div className="flex justify-center">Estado</div>
            <div className="flex justify-center">
              <Icon name="settings" className="text-accent" />
            </div>
          </div>
          {doctors.map((doctor) => (
            <div key={doctor.id} data-doctor={doctor.id} className={`${COLUMNS} items-center bg-gray-50 py-3 font-sans text-secondary hover:bg-white hover:text-primary`}>
              <div className="truncate">{doctor.email}</div>
              <div className="truncate">
                {doctor.firstName} {doctor.lastName}
              </div>
              <div className="flex justify-center">
                <label className="flex cursor-pointer items-center">
                  <input
                    type="checkbox"
                    className="custom-checkbox mr-2"
                    checked={doctor.isActive}
                    disabled={toggle.pending}
                    onChange={() => toggle.run(() => setDoctorActive(doctor.id, !doctor.isActive), { onError: (errors) => toast("error", errors.form!) })}
                  />
                  {doctor.isActive ? "Activo" : "Inactivo"}
                </label>
              </div>
              <div className="flex items-center justify-center gap-2">
                <IconButton icon="edit" label="Editar" variant="bare" size="auto" onClick={() => setEditing(doctor)} />
                <IconButton icon="delete" label="Eliminar" variant="bare" size="auto" onClick={() => setDeleting(doctor)} />
              </div>
            </div>
          ))}
          {doctors.length === 0 && (
            <div className={`${COLUMNS} rounded-b-lg bg-gray-50 py-12`}>
              <p className="col-span-4 text-center text-sm italic text-gray-500">No hay médicos.</p>
            </div>
          )}
        </div>
      </div>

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
    </div>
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
      icon={doctor ? "edit" : "person_add"}
      title={doctor ? "Editar médico" : "Agregar médico"}
      subtitle={doctor ? undefined : "Se enviará un correo electrónico al médico con los datos de acceso."}
      onClose={onClose}
    >
      <form noValidate onSubmit={submit} className="space-y-4 text-secondary">
        <Field label="Correo electrónico" type="email" {...bind("email")} />
        <div className="grid grid-cols-2 gap-4">
          <Field label="Nombre" {...bind("firstName")} />
          <Field label="Apellido" {...bind("lastName")} />
        </div>
        <AlertMessage message={errors.form} />
        <div className="mt-6 flex justify-end gap-3">
          <Button color="gray" onClick={onClose}>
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
