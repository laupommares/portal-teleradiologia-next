"use server";

import { runAction } from "@/server/guard";
import { account } from "@/server/services";
import { currentSessionId } from "@/server/session";

export async function updateProfile(input: { firstName: string; lastName: string; email: string; clinicName: string }) {
  return runAction({ event: "profile.update", error: "No se pudo actualizar el perfil. Volver a intentarlo." }, (actor) => account.updateProfile(actor, input));
}

export async function updatePassword(input: { current: string; password: string; confirmation: string }) {
  return runAction({ event: "profile.password", error: "No se pudo actualizar la contraseña. Volver a intentarlo." }, async (actor) =>
    account.updatePassword(actor, input, await currentSessionId()),
  );
}
