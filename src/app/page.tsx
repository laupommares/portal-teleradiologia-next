import { redirect } from "next/navigation";

import { requireActor } from "@/server/guard";

export default async function Home() {
  const actor = await requireActor();
  redirect(actor.role === "admin" ? "/admin" : "/studies");
}
