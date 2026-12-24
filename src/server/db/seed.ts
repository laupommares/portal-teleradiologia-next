import { count } from "drizzle-orm";

import type { StudyStatus } from "@/lib/study";

import { hashPassword } from "../passwords";
import { env } from "../env";
import { clinics, closeDb, db, doctors, notifications, orthancStudies, reportTemplates, studies, studyHistories, studyIncidences, studyReports, users } from ".";

// Datos ficticios para desarrollo. Las direcciones .test no existen en internet.
const PASSWORD = "Demo1234";
const HOUR = 3600_000;
const STATUSES: StudyStatus[] = ["unassigned", "uninformed", "informed", "uninformed", "rejected", "informed"];
const TYPES = ["TC de torax", "RM de rodilla", "RX de columna", "TC de abdomen", "RM de cerebro"];
const FIRST = ["ALMA", "BRUNO", "CARLA", "DARIO", "ELENA", "FABIAN", "GRETA", "HUGO", "IRIS", "JULIAN", "KARINA", "LEANDRO"];
const LAST = ["FICTICIA", "EJEMPLO", "PRUEBA", "MUESTRA", "DEMO"];

const COMPANIES = [
  { slug: "norte", name: "Centro Norte Demo", total: 57 },
  { slug: "sur", name: "Imágenes Sur Demo", total: 9 },
];

async function seedCompany({ slug, name, total }: (typeof COMPANIES)[number], password: string, now: number) {
  const user = async (email: string, firstName: string, lastName: string, role: "admin" | "medico") =>
    (await db().insert(users).values({ email, firstName, lastName, role, password, emailVerifiedAt: new Date() }).$returningId())[0]!.id;

  const adminId = await user(`admin@${slug}.test`, "Admin", `Demo ${slug}`, "admin");
  const clinicId = (await db().insert(clinics).values({ name, description: "Empresa ficticia", userId: adminId }).$returningId())[0]!.id;
  const team: { id: number; userId: number }[] = [];
  for (const [index, lastName] of ["Demo Uno", "Demo Dos", "Demo Inactivo"].entries()) {
    const userId = await user(`medico${index + 1}@${slug}.test`, "Médico", lastName, "medico");
    team.push({ userId, id: (await db().insert(doctors).values({ clinicId, userId, isActive: index < 2 }).$returningId())[0]!.id });
  }
  await db().insert(reportTemplates).values([
    { clinicId, name: "Tomografía de tórax", content: "<div><strong>Técnica</strong><br>Adquisición helicoidal sin contraste.<br><br><strong>Hallazgos</strong><br>Sin particularidades.</div>" },
    { clinicId, name: "Resonancia de rodilla", content: "<div><strong>Hallazgos</strong><br>Meniscos y ligamentos conservados.</div>" },
  ]);

  for (let i = 0; i < total; i++) {
    const status = STATUSES[i % STATUSES.length]!;
    const doctor = status === "unassigned" ? null : team[i % 2]!;
    const createdAt = new Date(now - (total - i) * 5 * HOUR);
    const [study] = await db()
      .insert(studies)
      .values({
        clinicId, createdAt, status, doctorId: doctor?.id ?? null,
        patientId: `FIC-${1000 + i}`, patientName: `${LAST[i % LAST.length]}^${FIRST[i % FIRST.length]} ${i + 1}`,
        type: TYPES[i % TYPES.length]!, birthDate: `19${50 + (i % 50)}-0${1 + (i % 9)}-15`, sex: i % 2 ? "M" : "F",
        maxResolutionDate: doctor ? new Date(now + ((i % 9) - 2) * 6 * HOUR) : null,
      })
      .$returningId();
    const studyId = study!.id;
    for (let n = 0; n <= (i % 7 === 0 ? 2 : 0); n++) {
      await db().insert(orthancStudies).values({ clinicId, studyId, uid: `demo-${studyId}-${n}`, studyInstanceUid: `1.2.826.0.1.3680043.10.9999.${studyId}.${n}` });
    }
    if (i % 3 === 0) await db().insert(studyHistories).values({ clinicId, studyId, description: "Control anual. Sin antecedentes relevantes." });
    if (doctor && (status === "rejected" || i % 5 === 0)) {
      await db().insert(studyIncidences).values([
        { clinicId, studyId, userId: doctor.userId, message: "Falta la serie con contraste.", createdAt: new Date(now - 26 * HOUR), readAt: new Date(now - 25 * HOUR) },
        { clinicId, studyId, userId: adminId, message: "Se vuelve a subir hoy.", createdAt: new Date(now - 2 * HOUR) },
      ]);
    }
    if (doctor && status === "informed") {
      await db().insert(studyReports).values({ clinicId, studyId, doctorId: doctor.id, content: "<div><strong>Informe de ejemplo</strong><br>Estudio sin hallazgos patológicos. Texto ficticio.</div>" });
    }
  }
  await db().insert(notifications).values([
    { userId: adminId, type: "info", title: "Estudios subidos", content: "Se agregaron 3 estudios." },
    { userId: team[0]!.userId, type: "info", title: "Nuevos estudios asignados", content: "Se asignaron 4 estudios para informar." },
  ]);
}

async function main() {
  const { hostname } = new URL(env().DATABASE_URL);
  if (process.env.NODE_ENV === "production" || !["127.0.0.1", "localhost"].includes(hostname)) throw new Error("Los datos ficticios solo se cargan en una base local.");
  const [existing] = await db().select({ total: count() }).from(users);
  if (existing!.total > 0) {
    console.log("La base ya tiene usuarios: no se cargó nada.");
  } else {
    const password = await hashPassword(PASSWORD);
    for (const company of COMPANIES) await seedCompany(company, password, Date.now());
    console.log(`Datos ficticios cargados. Contraseña de todas las cuentas: ${PASSWORD}`);
  }
  await closeDb();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
