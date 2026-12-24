import { and, asc, eq, inArray, ne } from "drizzle-orm";

import { fail, type ActionResult } from "@/lib/result";
import type { DoctorOption, DoctorRow } from "@/lib/types";
import { EMAIL_TAKEN, personSchema, validate, type DoctorInput } from "@/lib/validation";

import { audit } from "../audit";
import { db, doctors, isDuplicate, sessions, studies, studyIncidences, studyReports, users, userTokens, type Tx } from "../db";
import { randomPasswordHash } from "../passwords";
import { enqueue } from "../queue";
import type { Actor } from "../session";

const NOT_FOUND = "No se encontró el médico.";

export async function listDoctors(actor: Actor): Promise<DoctorRow[]> {
  return db()
    .select({ id: doctors.id, email: users.email, firstName: users.firstName, lastName: users.lastName, isActive: doctors.isActive })
    .from(doctors)
    .innerJoin(users, eq(users.id, doctors.userId))
    .where(eq(doctors.clinicId, actor.clinicId))
    .orderBy(asc(doctors.id));
}

/** Médicos activos, para asignar y filtrar. */
export async function listDoctorOptions(actor: Actor): Promise<DoctorOption[]> {
  const rows = (await listDoctors(actor)).filter((doctor) => doctor.isActive);
  return rows.map(({ id, firstName, lastName }) => ({ id, name: `${firstName} ${lastName}` }));
}

async function lockDoctor(tx: Tx, actor: Actor, id: number) {
  const [doctor] = await tx
    .select({ id: doctors.id, userId: doctors.userId, email: users.email })
    .from(doctors)
    .innerJoin(users, eq(users.id, doctors.userId))
    .where(and(eq(doctors.id, id), eq(doctors.clinicId, actor.clinicId)))
    .for("update");
  return doctor;
}

export async function addDoctor(actor: Actor, input: DoctorInput): Promise<ActionResult> {
  const parsed = validate(personSchema, input);
  if (!parsed.ok) return parsed;
  const password = await randomPasswordHash();
  try {
    await db().transaction(async (tx) => {
      const [user] = await tx.insert(users).values({ ...parsed.data, password, role: "medico" }).$returningId();
      const [doctor] = await tx.insert(doctors).values({ userId: user!.id, clinicId: actor.clinicId }).$returningId();
      await audit(tx, actor, { action: "doctor.create", entity: "doctor", entityId: doctor!.id });
      // Dentro de la transacción: sin correo no hay cómo activar la cuenta. La demora deja confirmar el alta antes.
      await enqueue("send-email", { kind: "new-account", userId: user!.id }, { delay: 1500 });
    });
  } catch (error) {
    if (isDuplicate(error)) return fail({ email: EMAIL_TAKEN });
    throw error;
  }
  return { ok: true, message: "Médico agregado." };
}

export async function updateDoctor(actor: Actor, id: number, input: DoctorInput): Promise<ActionResult> {
  const parsed = validate(personSchema, input);
  if (!parsed.ok) return parsed;
  try {
    return await db().transaction(async (tx) => {
      const doctor = await lockDoctor(tx, actor, id);
      if (!doctor) return fail(NOT_FOUND);
      await tx.update(users).set(parsed.data).where(eq(users.id, doctor.userId));
      if (doctor.email !== parsed.data.email) await tx.delete(userTokens).where(eq(userTokens.userId, doctor.userId));
      await audit(tx, actor, { action: "doctor.update", entity: "doctor", entityId: id });
      return { ok: true, message: "Médico actualizado." };
    });
  } catch (error) {
    if (isDuplicate(error)) return fail({ email: EMAIL_TAKEN });
    throw error;
  }
}

export async function setDoctorActive(actor: Actor, id: number, active: boolean): Promise<ActionResult> {
  return db().transaction(async (tx) => {
    const doctor = await lockDoctor(tx, actor, id);
    if (!doctor) return fail(NOT_FOUND);
    await tx.update(doctors).set({ isActive: active }).where(eq(doctors.id, id));
    if (!active) await tx.delete(sessions).where(eq(sessions.userId, doctor.userId));
    await audit(tx, actor, { action: active ? "doctor.activate" : "doctor.deactivate", entity: "doctor", entityId: id });
    return { ok: true, message: active ? "Médico activado." : "Médico desactivado." };
  });
}

/**
 * La referencia borra los informes del médico y falla si quedan estudios asignados.
 * Un informe finalizado es documentación clínica: solo se elimina un médico sin historial;
 * si lo tiene, corresponde desactivarlo. Los estudios sin informar vuelven a «Sin asignar».
 */
export async function deleteDoctor(actor: Actor, id: number): Promise<ActionResult> {
  return db().transaction(async (tx) => {
    const doctor = await lockDoctor(tx, actor, id);
    if (!doctor) return fail(NOT_FOUND);
    const own = and(eq(studies.clinicId, actor.clinicId), eq(studies.doctorId, id));
    const [[closed], [message]] = await Promise.all([
      tx.select({ id: studies.id }).from(studies).where(and(own, ne(studies.status, "uninformed"))).limit(1),
      tx.select({ id: studyIncidences.id }).from(studyIncidences).where(eq(studyIncidences.userId, doctor.userId)).limit(1),
    ]);
    if (closed || message) return fail("No se puede eliminar un médico con estudios informados, rechazados o con incidencias. Desactivarlo para quitarle el acceso.");

    const pending = await tx.select({ id: studies.id }).from(studies).where(own).for("update");
    await tx.delete(studyReports).where(and(eq(studyReports.clinicId, actor.clinicId), eq(studyReports.doctorId, id)));
    if (pending.length) {
      await tx
        .update(studies)
        .set({ status: "unassigned", doctorId: null, maxResolutionDate: null })
        .where(inArray(studies.id, pending.map((study) => study.id)));
    }
    await tx.delete(doctors).where(eq(doctors.id, id));
    await tx.delete(users).where(eq(users.id, doctor.userId));
    await audit(tx, actor, { action: "doctor.delete", entity: "doctor", entityId: id, details: { unassigned: pending.length } });
    return { ok: true, message: "Médico eliminado." };
  });
}
