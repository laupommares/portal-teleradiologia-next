import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";

import { z } from "zod";

import { emailSchema } from "@/lib/validation";

import { audit } from "../audit";
import { clinics, closeDb, db, isDuplicate, users } from "../db";
import { randomPasswordHash } from "../passwords";
import { closeQueues, enqueue } from "../queue";

const required = (label: string, min = 1) => z.string().trim().min(min, `${label} debe tener al menos ${min === 1 ? "1 carácter" : `${min} caracteres`}.`).max(255);
export const adminSchema = z.object({
  email: emailSchema,
  firstName: required("El nombre", 2),
  lastName: required("El apellido", 2),
  clinicName: required("El nombre de la clínica"),
  clinicDescription: required("La descripción"),
});

/** Alta de una empresa con su cuenta de administración. La contraseña se crea desde el enlace del correo. */
export async function createAdmin(input: z.input<typeof adminSchema>) {
  const { clinicName, clinicDescription, ...person } = adminSchema.parse(input);
  const password = await randomPasswordHash();
  return db().transaction(async (tx) => {
    const [user] = await tx.insert(users).values({ ...person, password, role: "admin" }).$returningId();
    const [clinic] = await tx.insert(clinics).values({ name: clinicName, description: clinicDescription, userId: user!.id }).$returningId();
    await audit(tx, { userId: null, clinicId: clinic!.id }, { action: "clinic.create", entity: "clinic", entityId: clinic!.id });
    await enqueue("send-email", { kind: "new-account", userId: user!.id }, { delay: 1500 });
    return { userId: user!.id, clinicId: clinic!.id };
  });
}

const QUESTIONS = { email: "Correo electrónico", firstName: "Nombre", lastName: "Apellido", clinicName: "Nombre de la clínica", clinicDescription: "Descripción de la clínica" } as const;

export async function run() {
  const { values } = parseArgs({ options: Object.fromEntries(Object.keys(QUESTIONS).map((key) => [key, { type: "string" as const }])) });
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  // Por líneas, para que también funcione con la entrada redirigida.
  const lines = terminal[Symbol.asyncIterator]();
  const answers: Record<string, string> = {};
  for (const [key, label] of Object.entries(QUESTIONS)) {
    const given = values[key] as string | undefined;
    if (given === undefined) process.stdout.write(`${label}: `);
    answers[key] = given ?? (await lines.next()).value ?? "";
  }
  terminal.close();
  try {
    await createAdmin(answers as z.input<typeof adminSchema>);
    console.log("Cuenta creada. Se envió el correo para crear la contraseña.");
  } catch (error) {
    process.exitCode = 1;
    if (error instanceof z.ZodError) error.issues.forEach((issue) => console.error(issue.message));
    else console.error(isDuplicate(error) ? "Este correo electrónico ya está registrado." : "No se pudo crear la cuenta. Verificar la base de datos y Redis.");
  } finally {
    await closeQueues();
    await closeDb();
  }
}
