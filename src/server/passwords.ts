import { randomBytes } from "node:crypto";

import bcrypt from "bcryptjs";

const ROUNDS = 12;
let dummy: Promise<string> | undefined;

export const hashPassword = (password: string) => bcrypt.hash(password, ROUNDS);

/** Contraseña que nadie conoce: la persona define la suya desde el enlace del correo. */
export const randomPasswordHash = () => hashPassword(randomBytes(32).toString("base64"));

/** Sin usuario se compara igual contra un hash ficticio, para no revelar por tiempo qué correos existen. */
export async function verifyPassword(password: string, hash: string | undefined): Promise<boolean> {
  const matches = await bcrypt.compare(password, hash ?? (await (dummy ??= randomPasswordHash())));
  return hash !== undefined && matches;
}
