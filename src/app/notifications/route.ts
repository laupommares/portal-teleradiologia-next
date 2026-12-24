import { authorizeRoute } from "@/server/guard";
import { notifications } from "@/server/services";

export async function GET() {
  const actor = await authorizeRoute();
  if (actor instanceof Response) return actor;
  return Response.json(await notifications.listNotifications(actor), { headers: { "cache-control": "no-store" } });
}
