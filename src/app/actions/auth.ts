"use server";

import type { ActionResult } from "@/lib/result";
import { fail } from "@/lib/result";
import { log } from "@/server/log";
import { account } from "@/server/services";
import { clientIp, endSession, startSession } from "@/server/session";

const text = (value: unknown) => (typeof value === "string" ? value : "");

export async function login(input: { email: string; password: string; remember: boolean }): Promise<ActionResult> {
  try {
    const result = await account.authenticate({ email: text(input?.email), password: text(input?.password), ip: await clientIp() });
    if (!result.ok) return result;
    await startSession(result.data!.userId, input.remember === true);
    return { ok: true };
  } catch (error) {
    log.error("auth.login", error);
    return fail("No se pudo iniciar sesión. Volver a intentarlo en unos minutos.");
  }
}

export async function logout(): Promise<void> {
  await endSession();
}

export async function forgotPassword(email: string): Promise<ActionResult> {
  try {
    return await account.forgotPassword(text(email), await clientIp());
  } catch (error) {
    log.error("auth.forgot", error);
    return fail("No se pudo enviar el enlace. Volver a intentarlo en unos minutos.");
  }
}

export async function resetPassword(input: { hash: string; password: string; confirmation: string }): Promise<ActionResult> {
  try {
    return await account.resetPassword({ hash: text(input?.hash), password: text(input?.password), confirmation: text(input?.confirmation) });
  } catch (error) {
    log.error("auth.reset", error);
    return fail("No se pudo restablecer la contraseña. Volver a intentarlo o solicitar un enlace nuevo.");
  }
}
