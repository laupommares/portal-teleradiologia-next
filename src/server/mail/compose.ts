import { and, eq } from "drizzle-orm";

import { formatPatientName } from "@/lib/patient-name";

import { clinics, db, doctors, studies, users } from "../db";
import { env } from "../env";
import type { MailJob } from "../queue";
import { issueToken, NEW_ACCOUNT_MINUTES, RESET_MINUTES } from "../services/account";
import { formatDateTime } from "../time";
import { renderMail, type Mail } from "./templates";

export type Outgoing = Mail & { to: string };

const link = (path: string) => env().APP_URL + path;
const SOON = "Se recomienda revisarlo lo antes posible.";

async function getUser(id: number) {
  const [user] = await db().select({ email: users.email, role: users.role, firstName: users.firstName, lastName: users.lastName }).from(users).where(eq(users.id, id));
  return user && { email: user.email, role: user.role, name: `${user.firstName} ${user.lastName}` };
}

async function getDoctor(id: number) {
  const [doctor] = await db().select({ userId: doctors.userId }).from(doctors).where(and(eq(doctors.id, id), eq(doctors.isActive, true)));
  return doctor && getUser(doctor.userId);
}

/** Arma el correo con los datos actuales. Null si ya no hay a quién enviarlo. */
export async function composeMail(job: MailJob): Promise<Outgoing | null> {
  switch (job.kind) {
    case "reset-password": {
      const user = await getUser(job.userId);
      if (!user) return null;
      const token = await issueToken(job.userId, RESET_MINUTES);
      return {
        to: user.email,
        ...renderMail({
          subject: "Restablecer contraseña",
          heading: `Hola, ${user.name}:`,
          paragraphs: ["Se recibió una solicitud para restablecer la contraseña de la cuenta.", "Para crear una contraseña nueva, hacer clic en el botón. El enlace vence en una hora."],
          button: { label: "Restablecer contraseña", url: link(`/auth/reset-password?hash=${token}`) },
          note: "Si la solicitud no se hizo desde esta cuenta, este correo puede ignorarse: la contraseña actual sigue vigente.",
        }),
      };
    }
    case "new-account": {
      const user = await getUser(job.userId);
      if (!user) throw new Error("La cuenta todavía no está disponible");
      const token = await issueToken(job.userId, NEW_ACCOUNT_MINUTES);
      return {
        to: user.email,
        ...renderMail({
          subject: "Cuenta creada: crear contraseña",
          heading: `Hola, Dr./Dra. ${user.name}:`,
          paragraphs: [`Se creó una cuenta de ${user.role === "admin" ? "administración" : "médico"} en la plataforma. Para empezar a usarla, es necesario crear una contraseña. El enlace vence en 7 días.`],
          button: { label: "Crear contraseña", url: link(`/auth/reset-password?hash=${token}`) },
        }),
      };
    }
    case "study-assigned": {
      const doctor = await getDoctor(job.doctorId);
      if (!doctor) return null;
      const one = job.studyIds.length === 1;
      return {
        to: doctor.email,
        ...renderMail({
          subject: one ? "Nuevo estudio asignado" : "Nuevos estudios asignados",
          heading: `Hola, Dr./Dra. ${doctor.name}:`,
          paragraphs: [one ? "Se asignó un nuevo estudio para informar." : `Se asignaron ${job.studyIds.length} estudios nuevos para informar.`],
          button: one ? { label: "Ver estudio", url: link(`/reports/create/${job.studyIds[0]}`) } : { label: "Ver estudios", url: link("/studies") },
          note: one ? SOON : "Se recomienda revisarlos lo antes posible.",
        }),
      };
    }
    case "study-review": {
      const doctor = await getDoctor(job.doctorId);
      if (!doctor) return null;
      return {
        to: doctor.email,
        ...renderMail({
          subject: "Revisión de informe solicitada",
          heading: `Hola, Dr./Dra. ${doctor.name}:`,
          paragraphs: ["El centro médico solicitó revisar el informe de un estudio para ampliarlo o aclararlo."],
          button: { label: "Ver estudio", url: link(`/reports/create/${job.studyId}`) },
          note: SOON,
        }),
      };
    }
    case "study-informed": {
      const [row] = await db()
        .select({ study: studies, adminId: clinics.userId, doctorUserId: doctors.userId })
        .from(studies)
        .innerJoin(clinics, eq(clinics.id, studies.clinicId))
        .innerJoin(doctors, eq(doctors.id, studies.doctorId))
        .where(eq(studies.id, job.studyId));
      const [admin, doctor] = row ? await Promise.all([getUser(row.adminId), getUser(row.doctorUserId)]) : [];
      if (!row || !admin || !doctor) return null;
      return {
        to: admin.email,
        ...renderMail({
          subject: "Estudio informado",
          heading: "Estudio informado",
          paragraphs: [`Dr./Dra. ${doctor.name} completó el informe de un estudio.`],
          details: [
            ["ID del estudio", String(row.study.id)],
            ["Paciente", formatPatientName(row.study.patientName)],
            ["Tipo de estudio", row.study.type ?? "-"],
            ["Modalidad", row.study.modality || "-"],
            ["Fecha", formatDateTime(row.study.createdAt)],
          ],
          button: { label: "Ver estudio", url: link(`/study/${row.study.id}/report/pdf`) },
        }),
      };
    }
  }
}
