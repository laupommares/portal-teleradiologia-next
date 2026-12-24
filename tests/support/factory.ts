import { randomUUID } from "node:crypto";

import { eq } from "drizzle-orm";

import type { StudyStatus } from "@/lib/study";
import { clinics, db, doctors, orthancStudies, studies, users } from "@/server/db";
import { queue, type JobMap } from "@/server/queue";
import type { Actor } from "@/server/session";

import { newUid } from "./dicom";

const HASH = "$2b$04$.................................................."; // No corresponde a ninguna contraseña.

export async function addUser(role: "admin" | "medico", email = `${randomUUID()}@example.test`) {
  const [user] = await db().insert(users).values({ email, role, firstName: "Persona", lastName: role === "admin" ? "Admin" : "Medica", password: HASH, emailVerifiedAt: new Date() }).$returningId();
  return user!.id;
}

export async function addDoctor(clinicId: number, isActive = true): Promise<Actor & { doctorId: number }> {
  const userId = await addUser("medico");
  const [doctor] = await db().insert(doctors).values({ clinicId, userId, isActive }).$returningId();
  return { userId, clinicId, role: "medico", doctorId: doctor!.id };
}

export async function company() {
  const userId = await addUser("admin");
  const [clinic] = await db().insert(clinics).values({ name: "Centro Ficticio", description: "Prueba", userId }).$returningId();
  const clinicId = clinic!.id;
  const admin: Actor = { userId, clinicId, role: "admin", doctorId: null };
  return { clinicId, admin, doctor: await addDoctor(clinicId) };
}

export async function addStudy(clinicId: number, status: StudyStatus = "unassigned", doctorId: number | null = null, extra: Partial<typeof studies.$inferInsert> = {}) {
  const [study] = await db()
    .insert(studies)
    .values({ clinicId, status, doctorId, patientId: randomUUID(), patientName: "FICTICIA^ALMA", type: "TC de torax", sex: "F", birthDate: "1980-02-01", ...extra })
    .$returningId();
  const uid = newUid();
  await db().insert(orthancStudies).values({ clinicId, studyId: study!.id, uid: `prueba-${uid}`.slice(-64), studyInstanceUid: uid });
  return study!.id;
}

export async function getStudyRow(id: number) {
  const [study] = await db().select().from(studies).where(eq(studies.id, id));
  return study;
}

export async function mailJobs(match: (job: JobMap["send-email"]) => boolean) {
  const jobs = await queue("emails").getJobs(["waiting", "delayed"]);
  return jobs.map((job) => job.data as JobMap["send-email"]).filter(match);
}
