import { PassThrough, pipeline, type Readable } from "node:stream";

import { ZipArchive } from "archiver";

import { formatPatientName } from "@/lib/patient-name";

import { audit } from "../audit";
import { db } from "../db";
import { log } from "../log";
import type { Actor } from "../session";
import * as storage from "../storage";
import { findStudy } from "./access";

export const slug = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** El ZIP se arma mientras se descarga: no deja copias en disco ni en el almacenamiento. */
export async function openStudyZip(actor: Actor, studyId: number): Promise<{ name: string; body: Readable } | { error: string }> {
  const study = await findStudy(db(), actor, studyId);
  if (!study) return { error: "No se encontró el estudio." };
  const prefix = storage.paths.patient(actor.clinicId, study.patientId);
  const keys = await storage.list(prefix);
  if (!keys.length) return { error: "No se encontraron archivos del estudio." };
  await audit(db(), actor, { action: "study.download", entity: "study", entityId: studyId });

  const archive = new ZipArchive({ zlib: { level: 1 } });
  // archiver trae su propia clase de stream: se entrega uno de Node. Si se corta la descarga, también se corta el armado.
  const body = pipeline(archive as unknown as Readable, new PassThrough(), () => undefined);
  void (async () => {
    for (const key of keys) {
      if (archive.destroyed) return;
      const { body: file } = await storage.getStream(key);
      const added = new Promise<void>((resolve, reject) => {
        archive.once("entry", () => resolve());
        archive.once("close", () => resolve());
        file.once("error", reject);
      });
      archive.append(file, { name: key.slice(prefix.length) });
      await added;
    }
    await archive.finalize();
  })().catch((error) => {
    log.error("study.zip", error, { studyId });
    archive.destroy(error as Error);
  });
  return { name: `estudio_${slug(formatPatientName(study.patientName))}.zip`, body };
}
