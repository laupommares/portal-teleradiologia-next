import { and, eq, notExists, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/mysql-core";

import { formatPatientName } from "@/lib/patient-name";

import { audit } from "../audit";
import { batches, batchFiles, db, isDuplicate, orthancStudies, studies, type Tx } from "../db";
import { DICOM_HEAD_BYTES, DicomUnreadable, readDicomTags } from "../dicom";
import { patientLock, studyLock, withLocks } from "../lock";
import { log } from "../log";
import { getStudy, OrthancUnavailable, storeInstance, type OrthancStudy } from "../orthanc";
import { enqueue } from "../queue";
import { push } from "../services/notifications";
import * as storage from "../storage";

const DEFAULT_ERROR = "No se pudieron procesar los archivos. Verificar el formato y volver a intentarlo.";
const NOT_STORED = "No se pudieron guardar los estudios.";
const UNEXPECTED = "Error inesperado al procesar los estudios.";
const UID_TAKEN = "No se pudo guardar el estudio: su identificador DICOM ya está en uso. Comunicarse con soporte.";
const HEAD_CONCURRENCY = 6;

/** Falla que no se arregla reintentando; el mensaje se muestra a la persona. */
export class PermanentFailure extends Error {}

type Group = { patientId: string; patientName: string; fileName: string; paths: string[]; uids: Set<string> };

async function findBatch(id: number) {
  const [batch] = await db().select().from(batches).where(eq(batches.id, id));
  return batch;
}

/** Carpeta del estudio dentro de la que se subió. */
export function studyFolder(relativePath: string): string {
  const folders = relativePath.split("/").slice(0, -1);
  return folders[1] ?? folders[0] ?? relativePath;
}

async function readGroups(prefix: string): Promise<Group[]> {
  const keys = (await storage.list(prefix)).filter((key) => !key.split("/").at(-1)!.startsWith("."));
  const groups = new Map<string, Group>();
  for (let i = 0; i < keys.length; i += HEAD_CONCURRENCY) {
    const chunk = keys.slice(i, i + HEAD_CONCURRENCY);
    const heads = await Promise.all(chunk.map((key) => storage.getHead(key, DICOM_HEAD_BYTES)));
    for (const [index, key] of chunk.entries()) {
      const relative = key.slice(prefix.length);
      let tags;
      try {
        tags = readDicomTags(heads[index]!);
      } catch (error) {
        if (!(error instanceof DicomUnreadable)) throw error;
        const folder = relative.split("/").slice(0, -1).join("/") || relative;
        throw new PermanentFailure(`No se pudo procesar el lote: hay estudios con etiquetas DICOM no reconocidas (Archivo | ${folder}). Quitar ese estudio de la carpeta y volver a subirla.`);
      }
      if (!tags) continue;
      const group = groups.get(tags.patientId) ?? { patientId: tags.patientId, patientName: tags.patientName, fileName: studyFolder(relative), paths: [], uids: new Set<string>() };
      group.paths.push(key);
      group.uids.add(tags.studyInstanceUid);
      groups.set(tags.patientId, group);
    }
  }
  return [...groups.values()];
}

export async function ingestBatch({ batchId }: { batchId: number }) {
  const batch = await findBatch(batchId);
  if (!batch || batch.status === "fail" || batch.status === "complete") return;
  await db().update(batches).set({ status: "processing" }).where(eq(batches.id, batchId));

  const groups = await readGroups(storage.paths.batch(batch.clinicId, batch.uuid));
  if (!groups.length) throw new PermanentFailure(DEFAULT_ERROR);

  await db().transaction(async (tx) => {
    for (const group of groups) {
      await tx
        .insert(batchFiles)
        .values({
          clinicId: batch.clinicId,
          batchId,
          fileName: group.fileName.slice(0, 255),
          patientId: group.patientId,
          patientName: formatPatientName(group.patientName).slice(0, 255),
          studiesByFile: group.uids.size,
          sourcePaths: group.paths,
          studyUids: [...group.uids],
        })
        .onDuplicateKeyUpdate({ set: { batchId } });
    }
    await tx.update(batches).set({ files: groups.length }).where(eq(batches.id, batchId));
  });
  const files = await db().select({ id: batchFiles.id }).from(batchFiles).where(and(eq(batchFiles.batchId, batchId), eq(batchFiles.status, "pending")));
  for (const file of files) await enqueue("store-patient", { batchId, fileId: file.id }, { jobId: `store-${file.id}` });
  await closeIfFinished(batchId);
}

export async function ingestFailed({ batchId }: { batchId: number }, error: Error) {
  const message = error instanceof PermanentFailure ? error.message : DEFAULT_ERROR;
  const failed = await db().transaction(async (tx) => {
    const [batch] = await tx.select({ status: batches.status }).from(batches).where(eq(batches.id, batchId)).for("update");
    if (!batch || batch.status === "fail" || batch.status === "complete") return false;
    await tx.update(batchFiles).set({ status: "fail", errorMessage: message }).where(and(eq(batchFiles.batchId, batchId), eq(batchFiles.status, "pending")));
    await tx.update(batches).set({ status: "fail", errorMessage: message }).where(eq(batches.id, batchId));
    return true;
  });
  if (failed) await enqueue("finish-batch", { batchId }, { jobId: `finish-${batchId}` });
}

export async function storePatient({ batchId, fileId }: { batchId: number; fileId: number }) {
  const [batch, [file]] = await Promise.all([findBatch(batchId), db().select().from(batchFiles).where(and(eq(batchFiles.id, fileId), eq(batchFiles.batchId, batchId)))]);
  if (!batch || !file || file.status !== "pending") return closeIfFinished(batchId);

  const { clinicId } = batch;
  await withLocks([patientLock(clinicId, file.patientId), ...file.studyUids.map(studyLock)], async () => {
    // Antes de tocar el PACS: un identificador de otra empresa no puede mezclar imágenes.
    for (const uid of file.studyUids) {
      const [owner] = await db().select({ clinicId: orthancStudies.clinicId }).from(orthancStudies).where(eq(orthancStudies.studyInstanceUid, uid));
      if (owner && owner.clinicId !== clinicId) throw new PermanentFailure(UID_TAKEN);
    }

    const stored = new Set<string>();
    for (const path of file.sourcePaths) {
      const { body, size } = await storage.getStream(path);
      const study = await storeInstance(body, size);
      if (study) stored.add(study);
      else log.warn("batch.file-skipped", { batchId, fileId });
    }
    if (!stored.size) throw new PermanentFailure("No se pudo leer el archivo DICOM.");

    const batchPrefix = storage.paths.batch(clinicId, batch.uuid);
    const patientPrefix = storage.paths.patient(clinicId, file.patientId);
    for (const path of file.sourcePaths) await storage.copy(path, patientPrefix + path.slice(batchPrefix.length));

    let already = false;
    for (const id of stored) already = (await registerStudy(batch, file.patientId, await getStudy(id))) || already;
    await db()
      .update(batchFiles)
      .set({ status: "complete", alreadyRegistered: already, errorMessage: already ? `El estudio de ${file.patientName} ya estaba registrado.` : null })
      .where(eq(batchFiles.id, fileId));
  });
  await closeIfFinished(batchId);
}

export async function storePatientFailed({ batchId, fileId }: { batchId: number; fileId: number }, error: Error) {
  const message = error instanceof PermanentFailure ? error.message : error instanceof OrthancUnavailable ? OrthancUnavailable.userMessage : UNEXPECTED;
  await db().update(batchFiles).set({ status: "fail", errorMessage: message }).where(and(eq(batchFiles.id, fileId), eq(batchFiles.status, "pending")));
  await closeIfFinished(batchId);
}

const isoDate = (value: string | undefined) => {
  const match = /^(\d{4})(\d{2})(\d{2})$/.exec(value ?? "");
  const text = match && `${match[1]}-${match[2]}-${match[3]}`;
  return text && !Number.isNaN(Date.parse(text)) && new Date(text).toISOString().startsWith(text) ? text : null;
};
const cut = (value: string | undefined, length = 255) => (value ?? "").trim().slice(0, length);

/** Devuelve true si el estudio ya estaba registrado. Un estudio agrupa todo lo del mismo paciente en la empresa. */
async function registerStudy(batch: { clinicId: number; userId: number }, patientId: string, study: OrthancStudy): Promise<boolean> {
  const { MainDicomTags: tags, PatientMainDicomTags: patient } = study;
  const instanceUid = cut(tags.StudyInstanceUID, 128);
  if (cut(patient.PatientID) !== patientId || !instanceUid) throw new PermanentFailure(NOT_STORED);
  const { clinicId } = batch;
  try {
    return await db().transaction(async (tx) => {
      const [known] = await tx.select({ clinicId: orthancStudies.clinicId }).from(orthancStudies).where(eq(orthancStudies.uid, study.ID));
      if (known && known.clinicId !== clinicId) throw new PermanentFailure(UID_TAKEN);
      if (known) return true;
      const studyId = await ensureStudy(tx, batch, patientId, study);
      await tx.insert(orthancStudies).values({
        clinicId,
        studyId,
        uid: study.ID,
        externalStudyId: cut(tags.StudyID),
        institutionName: cut(tags.InstitutionName) || null,
        referringPhysicianName: cut(tags.ReferringPhysicianName) || null,
        requestedProcedureDescription: cut(tags.RequestedProcedureDescription) || null,
        requestingPhysician: cut(tags.RequestingPhysician) || null,
        studyDate: cut(tags.StudyDate) || null,
        studyDescription: cut(tags.StudyDescription),
        studyInstanceUid: instanceUid,
      });
      return false;
    });
  } catch (error) {
    if (isDuplicate(error)) throw new PermanentFailure(UID_TAKEN);
    throw error;
  }
}

async function ensureStudy(tx: Tx, batch: { clinicId: number; userId: number }, patientId: string, study: OrthancStudy): Promise<number> {
  const { clinicId } = batch;
  const [existing] = await tx.select({ id: studies.id, deletingAt: studies.deletingAt }).from(studies).where(and(eq(studies.clinicId, clinicId), eq(studies.patientId, patientId))).for("update");
  if (existing?.deletingAt) throw new Error("El estudio se está eliminando");
  if (existing) return existing.id;
  const { MainDicomTags: tags, PatientMainDicomTags: patient } = study;
  const [created] = await tx
    .insert(studies)
    .values({
      clinicId,
      patientId,
      patientName: formatPatientName(cut(patient.PatientName)),
      type: cut(tags.StudyDescription) || null,
      birthDate: isoDate(patient.PatientBirthDate),
      sex: cut(patient.PatientSex, 16),
    })
    .$returningId();
  await audit(tx, batch, { action: "study.create", entity: "study", entityId: created!.id });
  return created!.id;
}

/** Cierra el lote cuando no queda nada pendiente. Solo un trabajo gana la actualización. */
async function closeIfFinished(batchId: number) {
  const pending = alias(batchFiles, "pending");
  const [result] = await db()
    .update(batches)
    .set({
      status: sql`if(exists(select 1 from ${batchFiles} where ${batchFiles.batchId} = ${batchId} and ${batchFiles.status} = 'complete'), 'complete', 'fail')`,
    })
    .where(
      and(
        eq(batches.id, batchId),
        eq(batches.status, "processing"),
        notExists(db().select({ one: sql`1` }).from(pending).where(and(eq(pending.batchId, batchId), eq(pending.status, "pending")))),
      ),
    );
  if (result.affectedRows) await enqueue("finish-batch", { batchId }, { jobId: `finish-${batchId}` });
}

type Summary = { patientName: string; studiesByFile: number; status: string; alreadyRegistered: boolean; errorMessage: string | null };

export function batchNotice(batch: { name: string; errorMessage: string | null }, files: Summary[]) {
  const failed = files.filter((file) => file.status !== "complete");
  const completed = files.filter((file) => file.status === "complete").reduce((sum, file) => sum + file.studiesByFile, 0);
  if (!files.length) {
    return { type: "error" as const, title: "No se pudo procesar el lote", content: `Lote ${batch.name}: ${batch.errorMessage ?? "Algunos estudios tienen errores y no se pudieron procesar."}` };
  }
  if (!failed.length) {
    const added = completed === 1 ? "Se agregó 1 estudio." : `Se agregaron ${completed} estudios.`;
    return { type: "info" as const, title: "Estudios subidos", content: added + (files.some((file) => file.alreadyRegistered) ? " Algunos ya existían y solo se actualizaron sus datos." : "") };
  }
  const names = [...new Set(failed.map((file) => file.patientName).filter(Boolean))];
  const summary = names.slice(0, 3).join(", ") + (names.length > 3 ? ` y ${names.length - 3} más` : "");
  if (completed > 0) {
    const done = completed === 1 ? "Se procesó 1 estudio" : `Se procesaron ${completed} estudios`;
    return { type: "warning" as const, title: "Lote procesado con errores", content: `${done}; ${failed.length} con errores: ${summary}.` };
  }
  const reasons = [...new Set(failed.map((file) => file.errorMessage).filter(Boolean))].join(" ");
  const many = failed.reduce((sum, file) => sum + file.studiesByFile, 0) > 1;
  return { type: "error" as const, title: "No se pudo procesar el lote", content: `${many ? "No se pudieron procesar los estudios de" : "No se pudo procesar el estudio de"} ${summary}. ${reasons}`.trim() };
}

export async function finishBatch({ batchId }: { batchId: number }) {
  const batch = await findBatch(batchId);
  if (!batch || batch.notifiedAt || !["complete", "fail"].includes(batch.status)) return;
  await storage.removePrefix(storage.paths.batch(batch.clinicId, batch.uuid));
  await db().transaction(async (tx) => {
    const [current] = await tx.select({ notifiedAt: batches.notifiedAt }).from(batches).where(eq(batches.id, batchId)).for("update");
    if (!current || current.notifiedAt) return;
    const files = await tx.select().from(batchFiles).where(eq(batchFiles.batchId, batchId));
    const { type, title, content } = batchNotice(batch, files);
    await push(tx, batch.userId, type, title, content);
    await tx.update(batches).set({ notifiedAt: new Date() }).where(eq(batches.id, batchId));
  });
}
