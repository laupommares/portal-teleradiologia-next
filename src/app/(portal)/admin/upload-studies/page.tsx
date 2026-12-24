import type { Metadata } from "next";

import { SectionHeader } from "@/components/layout/section-header";
import { UploadView } from "@/components/uploads/upload-view";
import { requireActor } from "@/server/guard";

export const metadata: Metadata = { title: "Subir estudios" };

export default async function UploadStudiesPage() {
  await requireActor("admin");
  return (
    <>
      <SectionHeader section="upload" />
      <UploadView />
    </>
  );
}
