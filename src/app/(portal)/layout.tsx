import type { Metadata } from "next";
import { cookies } from "next/headers";

import { Shell } from "@/components/layout/shell";
import { brand } from "@/config/brand";
import { requireActor } from "@/server/guard";
import { account, notifications } from "@/server/services";

export async function generateMetadata(): Promise<Metadata> {
  const actor = await requireActor();
  return { icons: { icon: actor.role === "admin" ? "/favicon-centro.svg" : "/favicon-medico.svg" } };
}

export default async function PortalLayout({ children }: LayoutProps<"/">) {
  const actor = await requireActor();
  const [viewer, items, jar] = await Promise.all([account.getViewer(actor), notifications.listNotifications(actor), cookies()]);
  return (
    <Shell brandName={brand.name} viewer={viewer} notifications={items} sidebarOpen={jar.get("sidebar")?.value !== "0"}>
      {children}
    </Shell>
  );
}
