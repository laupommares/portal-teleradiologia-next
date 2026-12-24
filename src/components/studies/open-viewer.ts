import { getViewerLink } from "@/app/actions/studies";
import { toast } from "@/components/ui/toast";

/** Weasis se abre por protocolo (`weasis://`): la página no navega. */
export async function openViewer(studyId: number) {
  const result = await getViewerLink(studyId).catch(() => null);
  if (result?.ok && result.data) {
    window.location.href = result.data;
    return;
  }
  toast("error", "No se pudieron abrir las imágenes. Volver a intentarlo en unos minutos.");
}
