import { z } from "zod";

import type { FieldErrors } from "./result";
import { templateContentError } from "./report";

const required = (message: string) => z.string().trim().min(1, message);
const minThree = (label: string) => required(`${label} es obligatorio.`).min(3, `${label} debe tener al menos 3 caracteres.`).max(255, `${label} no puede superar los 255 caracteres.`);

export const emailSchema = required("El correo electrónico es obligatorio.").max(255, "El correo electrónico no es válido.").pipe(z.email("El correo electrónico no es válido.")).transform((value) => value.toLowerCase());

export const personSchema = z.object({
  email: emailSchema,
  firstName: minThree("El nombre"),
  lastName: minThree("El apellido"),
});
export type DoctorInput = z.input<typeof personSchema>;

export const clinicNameSchema = minThree("El nombre del centro médico");

export const templateSchema = z.object({
  name: required("El nombre de la plantilla es obligatorio.").max(255, "El nombre de la plantilla no puede superar los 255 caracteres."),
  content: z.string().superRefine((html, context) => {
    const message = templateContentError(html);
    if (message) context.addIssue({ code: "custom", message });
  }),
});

/** Primer mensaje de cada campo, como en la referencia. */
export function validate<T>(schema: z.ZodType<T>, input: unknown): { ok: true; data: T } | { ok: false; errors: FieldErrors } {
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, data: parsed.data };
  const errors: FieldErrors = {};
  for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
  return { ok: false, errors };
}

export const EMAIL_TAKEN = "Este correo electrónico ya está registrado.";
