export type FieldErrors = Record<string, string>;

export type ActionResult<T = undefined> =
  | { ok: true; message?: string; data?: T }
  | { ok: false; errors: FieldErrors };

export const fail = (errors: FieldErrors | string): { ok: false; errors: FieldErrors } => ({
  ok: false,
  errors: typeof errors === "string" ? { form: errors } : errors,
});
