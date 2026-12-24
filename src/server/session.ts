import { cookies } from "next/headers";

import type { Role } from "@/lib/types";

export type Actor = { userId: number; role: Role; clinicId: number; doctorId: number | null };

// Etapa 2: sesión ficticia. La etapa 3 la reemplaza por sesiones en base.
export async function getActor(): Promise<Actor | null> {
  const role = (await cookies()).get("demo")?.value;
  if (role === "1") return { userId: 1, role: "admin", clinicId: 1, doctorId: null };
  if (role === "2") return { userId: 2, role: "medico", clinicId: 1, doctorId: 1 };
  return null;
}
export async function startSession(userId: number, remember: boolean) {
  (await cookies()).set("demo", String(userId), remember ? { maxAge: 86400 } : {});
}
export async function endSession() {
  (await cookies()).delete("demo");
}
export const currentSessionId = async () => "demo";
export const clientIp = async () => "local";
