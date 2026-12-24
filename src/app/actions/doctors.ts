"use server";

import type { DoctorInput } from "@/lib/validation";
import { parseId, runAction } from "@/server/guard";
import { doctors } from "@/server/services";

export async function addDoctor(input: DoctorInput) {
  return runAction({ role: "admin", event: "doctor.add", error: "No se pudo agregar el médico. Volver a intentarlo en unos minutos." }, (actor) => doctors.addDoctor(actor, input));
}

export async function updateDoctor(id: number, input: DoctorInput) {
  return runAction({ role: "admin", event: "doctor.update", error: "No se pudo actualizar el médico. Volver a intentarlo en unos minutos." }, (actor) =>
    doctors.updateDoctor(actor, parseId(id), input),
  );
}

export async function setDoctorActive(id: number, active: boolean) {
  return runAction({ role: "admin", event: "doctor.active", error: "No se pudo cambiar el estado del médico. Volver a intentarlo en unos minutos." }, (actor) =>
    doctors.setDoctorActive(actor, parseId(id), active === true),
  );
}

export async function deleteDoctor(id: number) {
  return runAction(
    { role: "admin", event: "doctor.delete", error: "No se pudo eliminar el médico. Volver a intentarlo; si el problema continúa, comunicarse con soporte." },
    (actor) => doctors.deleteDoctor(actor, parseId(id)),
  );
}
