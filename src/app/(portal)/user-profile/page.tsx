import type { Metadata } from "next";

import { SectionHeader } from "@/components/layout/section-header";
import { ProfileView } from "@/components/profile/profile-view";
import { requireActor } from "@/server/guard";
import { account } from "@/server/services";

export const metadata: Metadata = { title: "Perfil" };

export default async function ProfilePage() {
  const actor = await requireActor();
  return (
    <>
      <SectionHeader section="profile" />
      <ProfileView viewer={await account.getViewer(actor)} />
    </>
  );
}
