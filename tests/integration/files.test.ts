import { randomUUID } from "node:crypto";
import { Readable } from "node:stream";
import { text } from "node:stream/consumers";

import { and, eq } from "drizzle-orm";
import { afterAll, describe, expect, it, vi } from "vitest";

import { GET as proxy } from "@/app/visor/dicom-web/[...path]/route";
import { batches, batchFiles, db, notifications, orthancStudies, studies as table, studyDeletions } from "@/server/db";
import { cleanup } from "@/server/jobs/cleanup";
import { fileResponse } from "@/server/http";
import { deleteStudy, deleteStudyFailed } from "@/server/jobs/delete-study";
import { finishBatch, ingestBatch, ingestFailed, storePatient, storePatientFailed } from "@/server/jobs/upload";
import * as orthanc from "@/server/orthanc";
import { queue } from "@/server/queue";
import { dashboard, downloads, history, studies, uploads, viewer } from "@/server/services";
import type { Actor } from "@/server/session";
import * as storage from "@/server/storage";

import { buildDicom, newUid, type DicomOptions } from "../support/dicom";
import { addDoctor, addStudy, company, getStudyRow } from "../support/factory";

const created: string[] = [];
afterAll(async () => {
  for (const uid of created) {
    const rows = await db().select().from(orthancStudies).where(eq(orthancStudies.studyInstanceUid, uid));
    for (const row of rows) await orthanc.deleteOrthancStudy(row.uid, uid).catch(() => undefined);
  }
});

type File = DicomOptions & { path: string };
const file = (options: Partial<File> = {}): File => {
  const result = { patientId: `FIC-${randomUUID().slice(0, 8)}`, studyUid: newUid(), path: `Carpeta/Paciente/${randomUUID()}`, ...options };
  created.push(result.studyUid);
  return result;
};

async function upload(actor: Actor, files: (File | { path: string; raw: Buffer })[]) {
  const uuid = randomUUID();
  for (const item of files) await uploads.storeFile(actor, uuid, uploads.safeRelativePath(item.path)!, Readable.from([("raw" in item ? item.raw : buildDicom(item))]));
  expect(await uploads.completeBatch(actor, uuid)).toEqual({ ok: true });
  const [batch] = await db().select().from(batches).where(and(eq(batches.uuid, uuid), eq(batches.clinicId, actor.clinicId)));
  return batch!;
}

/** Hace lo mismo que el worker, sin esperas ni reintentos. */
async function runBatch(batchId: number) {
  await ingestBatch({ batchId }).catch((error) => ingestFailed({ batchId }, error));
  for (const { id: fileId } of await db().select({ id: batchFiles.id }).from(batchFiles).where(eq(batchFiles.batchId, batchId))) {
    await storePatient({ batchId, fileId }).catch((error) => storePatientFailed({ batchId, fileId }, error));
  }
  await finishBatch({ batchId });
  const [batch] = await db().select().from(batches).where(eq(batches.id, batchId));
  const items = await db().select().from(batchFiles).where(eq(batchFiles.batchId, batchId));
  return { batch: batch!, items };
}
const notices = (actor: Actor) => db().select().from(notifications).where(eq(notifications.userId, actor.userId));
const patientStudy = async (clinicId: number, patientId: string) => (await db().select().from(table).where(and(eq(table.clinicId, clinicId), eq(table.patientId, patientId))))[0];

describe("subida de estudios", () => {
  it("agrupa por paciente, registra en el PACS, avisa y borra la subida", async () => {
    const { admin, clinicId } = await company();
    const [a, b] = [file({ patientName: "ÑANDÚ^ANA" }), file({ birthDate: "19991340" })];
    const second = file({ patientId: a.patientId, patientName: a.patientName });
    const uploaded = await upload(admin, [a, { ...a, path: "Carpeta/Paciente/otra" }, second, b, { path: "Carpeta/.oculto", raw: Buffer.from("x") }]);
    expect(uploaded).toMatchObject({ name: "Carpeta", status: "pending" });
    const { batch, items } = await runBatch(uploaded.id);
    expect(batch).toMatchObject({ status: "complete", files: 2 });
    expect(items.map((item) => `${item.fileName} ${item.studiesByFile} ${item.status}`).sort()).toEqual(["Paciente 1 complete", "Paciente 2 complete"]);

    const study = await patientStudy(clinicId, a.patientId);
    expect(study).toMatchObject({ status: "unassigned", patientName: "Ñandú Ana", type: "TC DE TORAX", birthDate: "1980-02-01", sex: "F" });
    expect((await patientStudy(clinicId, b.patientId))!.birthDate).toBeNull();
    const { rows } = await studies.listStudies(admin, { status: "default", doctorId: null, page: 1, itemsPerPage: 50, sortBy: "id", sortDirection: "desc" });
    expect(rows.find((row) => row.id === study!.id)).toMatchObject({ extraStudies: 1 });
    expect(await notices(admin)).toMatchObject([{ title: "Estudios subidos", content: "Se agregaron 3 estudios." }]);
    expect(await storage.list(storage.paths.batch(clinicId, batch.uuid))).toEqual([]);
    expect(await storage.list(storage.paths.patient(clinicId, a.patientId))).toHaveLength(3);
    await finishBatch({ batchId: batch.id });
    expect(await notices(admin)).toHaveLength(1);
  });

  it("al repetir un estudio no lo duplica y lo aclara en el aviso", async () => {
    const { admin, clinicId } = await company();
    const a = file();
    for (let i = 0; i < 2; i++) await runBatch((await upload(admin, [a])).id);
    expect(await db().select().from(table).where(eq(table.clinicId, clinicId))).toHaveLength(1);
    expect((await notices(admin)).at(-1)!.content).toBe("Se agregó 1 estudio. Algunos ya existían y solo se actualizaron sus datos.");
  });

  it("falla entero si un archivo no es DICOM", async () => {
    const { admin, clinicId } = await company();
    const { batch } = await runBatch((await upload(admin, [file(), { path: "Carpeta/Otro/roto", raw: Buffer.from("no es una imagen") }])).id);
    expect(batch.status).toBe("fail");
    expect(batch.errorMessage).toContain("Archivo | Carpeta/Otro");
    expect(await notices(admin)).toMatchObject([{ type: "error", title: "No se pudo procesar el lote" }]);
    expect(await db().select().from(table).where(eq(table.clinicId, clinicId))).toEqual([]);
  });

  it("no mezcla empresas: mismo paciente sí, mismo estudio DICOM no", async () => {
    const [one, two] = await Promise.all([company(), company()]);
    const a = file();
    await runBatch((await upload(one.admin, [a])).id);
    const same = await runBatch((await upload(two.admin, [a])).id);
    expect(same.batch.status).toBe("fail");
    expect(same.items[0]!.errorMessage).toContain("ya está en uso");
    expect(await patientStudy(two.clinicId, a.patientId)).toBeUndefined();
    await runBatch((await upload(two.admin, [file({ patientId: a.patientId })])).id);
    expect(await patientStudy(two.clinicId, a.patientId)).toBeDefined();
  });

  it("avisa si el PACS no responde", async () => {
    const { admin } = await company();
    const spy = vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("sin conexión"));
    try {
      const { items, batch } = await runBatch((await upload(admin, [file()])).id);
      expect(batch.status).toBe("fail");
      expect(items[0]!.errorMessage).toContain("el servidor de imágenes no responde");
    } finally {
      spy.mockRestore();
    }
  });

  it("no cierra un lote vacío ni procesa dos veces el mismo", async () => {
    const [{ admin }, outside] = await Promise.all([company(), company()]);
    expect(await uploads.completeBatch(admin, randomUUID())).toEqual({ ok: false, errors: { form: "No se pudo procesar ningún estudio. Verificar el formato de los archivos." } });
    const batch = await upload(admin, [file()]);
    expect(await uploads.completeBatch(admin, batch.uuid)).toEqual({ ok: true });
    expect((await uploads.storeFile(admin, batch.uuid, "a/b.dcm", Readable.from(["x"]))).ok).toBe(false);
    expect((await uploads.completeBatch(outside.admin, batch.uuid)).ok).toBe(false);
    expect((await queue("uploads").getJobs(["waiting"])).filter((job) => job.id === `ingest-${batch.id}`)).toHaveLength(1);
  });
});

describe("eliminación, ZIP y visor", () => {
  const request = (path: string, token: string, search = "") =>
    proxy(new Request(`https://portal.test/visor/dicom-web/${path}${search}`, { headers: { token, accept: "application/dicom+json" } }), { params: Promise.resolve({ path: path.split("/") }) });

  it("entrega solo las imágenes del estudio autorizado y corta al reasignar", async () => {
    const { admin, clinicId, doctor } = await company();
    const [a, b] = [file(), file()];
    await runBatch((await upload(admin, [a, b])).id);
    const id = (await patientStudy(clinicId, a.patientId))!.id;
    await studies.assignStudy(admin, id, doctor.doctorId);
    expect((await viewer.createViewerLink(await addDoctor(clinicId), id)).ok).toBe(false);
    const link = await viewer.createViewerLink(doctor, id);
    const decoded = decodeURIComponent((link as { data: string }).data);
    expect(decoded).toMatch(/^weasis:\/\/\?\$dicom:rs --url 'https:\/\/portal\.test\/visor\/dicom-web' --header 'Token: [\w-]{43}' -r 'studyUID=[\d.]+'$/);
    expect(decoded).not.toContain(a.patientId);
    const token = /Token: ([\w-]+)/.exec(decoded)![1]!;

    const found = await request("studies", token, `?StudyInstanceUID=${a.studyUid}`);
    expect(found.status).toBe(200);
    const body = await found.text();
    expect(body).toContain(a.studyUid);
    expect(body).not.toContain("127.0.0.1");
    const series = await request(`studies/${a.studyUid}/series`, token);
    expect(series.status).toBe(200);
    expect(await series.text()).toContain(`https://portal.test/visor/dicom-web/studies/${a.studyUid}/series/`);

    for (const [path, search] of [["studies", ""], ["studies", `?StudyInstanceUID=${b.studyUid}`], ["studies", `?StudyInstanceUID=${a.studyUid},${b.studyUid}`], [`studies/${b.studyUid}/series`, ""]] as const) {
      expect((await request(path, token, search)).status).toBe(403);
    }
    expect((await request("series", token)).status).toBe(404);
    expect((await request("studies/../../system", token)).status).toBe(404);
    expect((await request("studies", "x".repeat(43), `?StudyInstanceUID=${a.studyUid}`)).status).toBe(401);

    await studies.assignStudy(admin, id, (await addDoctor(clinicId)).doctorId);
    expect((await request(`studies/${a.studyUid}/series`, token)).status).toBe(401);
  });

  it("descarga el ZIP y luego elimina imágenes, archivos y registros", async () => {
    const [{ admin, clinicId, doctor }, outside] = await Promise.all([company(), company()]);
    const a = file({ patientName: "FICTICIA^ÁNGELA" });
    await runBatch((await upload(admin, [a, { ...a, path: "Carpeta/Paciente/dos" }])).id);
    const id = (await patientStudy(clinicId, a.patientId))!.id;
    expect(await downloads.openStudyZip(outside.admin, id)).toEqual({ error: "No se encontró el estudio." });
    expect(await downloads.openStudyZip(doctor, id)).toEqual({ error: "No se encontró el estudio." });
    const zip = await downloads.openStudyZip(admin, id);
    if ("error" in zip) throw new Error(zip.error);
    expect(zip.name).toBe("estudio_ficticia-angela.zip");
    const data = Buffer.from(await fileResponse(zip.body, "application/zip", "attachment").arrayBuffer());
    expect(data.subarray(0, 2).toString()).toBe("PK");
    expect(data.toString("latin1").split("Carpeta/Paciente/dos.dcm").length).toBe(3);

    await history.addAttachment(admin, id, "orden.pdf", Readable.from(["%PDF-1.7"]));
    const job = { studyId: id, clinicId, userId: admin.userId };
    await deleteStudy(job);
    expect(await getStudyRow(id)).toBeDefined();
    await studies.deleteStudies(admin, [id]);
    await deleteStudy(job);
    expect(await getStudyRow(id)).toBeUndefined();
    expect(await db().select().from(studyDeletions).where(eq(studyDeletions.studyId, id))).toHaveLength(1);
    expect(await storage.list(storage.paths.patient(clinicId, a.patientId))).toEqual([]);
    expect(await storage.list(storage.paths.attachments(clinicId, id))).toEqual([]);
    const lookup = await orthanc.orthancFetch("/tools/lookup", { method: "POST", body: a.studyUid });
    expect(await lookup.json()).toEqual([]);
    expect(await dashboard.getStats(admin)).toMatchObject({ total: 0, historicTotal: 1 });
    await deleteStudy(job);
  });

  it("si la eliminación falla, el estudio vuelve a estar disponible", async () => {
    const { admin, clinicId } = await company();
    const id = await addStudy(clinicId);
    await studies.deleteStudies(admin, [id]);
    await deleteStudyFailed({ studyId: id, clinicId, userId: admin.userId });
    expect((await getStudyRow(id))!.deletingAt).toBeNull();
  });
});

describe("historia clínica", () => {
  it("guarda descripción y archivos con el mismo nombre sin pisarlos", async () => {
    const { admin, clinicId, doctor } = await company();
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    expect(await history.saveHistory(admin, id, " ", false)).toEqual({ ok: false, errors: { form: "Agregar una descripción o al menos un archivo." } });
    for (const content of ["%PDF uno", "%PDF dos"]) expect(await history.addAttachment(admin, id, "orden.pdf", Readable.from([content]))).toBe(true);
    expect(await history.saveHistory(admin, id, "Control anual", true)).toEqual({ ok: true, message: "Historia clínica guardada." });
    const opened = await history.openHistory(doctor, id);
    if (!opened.ok) throw new Error();
    expect(opened.data).toMatchObject({ description: "Control anual", attachments: [{ name: "orden.pdf" }, { name: "orden.pdf" }] });
    const contents = await Promise.all(opened.data!.attachments.map(async (item) => text((await storage.getStream((await history.getAttachment(doctor, id, item.id))!.key)).body)));
    expect(contents).toEqual(["%PDF uno", "%PDF dos"]);
  });

  it("niega el acceso a otra empresa, a médicos ajenos y con el número de otro estudio", async () => {
    const [{ admin, clinicId, doctor }, outside] = await Promise.all([company(), company()]);
    const id = await addStudy(clinicId, "uninformed", doctor.doctorId);
    await history.addAttachment(admin, id, "orden.pdf", Readable.from(["%PDF"]));
    const opened = await history.openHistory(admin, id);
    const attachmentId = (opened as { data: { attachments: { id: number }[] } }).data.attachments[0]!.id;
    for (const actor of [outside.admin, outside.doctor, await addDoctor(clinicId)]) {
      expect(await history.getAttachment(actor, id, attachmentId)).toBeNull();
      expect((await history.openHistory(actor, id)).ok).toBe(false);
      expect(await history.canAttach(actor, id)).toBe(false);
    }
    expect(await history.canAttach(doctor, id)).toBe(false);
    expect(await history.addAttachment(outside.admin, id, "x.pdf", Readable.from(["%PDF"]))).toBe(false);
    expect(await storage.list(storage.paths.attachments(outside.clinicId, id))).toEqual([]);
    expect(await history.getAttachment(outside.admin, await addStudy(outside.clinicId), attachmentId)).toBeNull();
  });
});

describe("limpieza", () => {
  it("exige al menos una hora y conserva lo reciente", async () => {
    const { admin, clinicId } = await company();
    const uuid = randomUUID();
    await uploads.storeFile(admin, uuid, "a/b.dcm", Readable.from(["x"]));
    await expect(cleanup({ hours: 0 })).rejects.toThrow("La antigüedad mínima es de una hora.");
    await cleanup({ hours: 1 });
    expect(await storage.list(storage.paths.batch(clinicId, uuid))).toHaveLength(1);
    const later = vi.spyOn(storage, "uploadFolders").mockResolvedValue([{ prefix: storage.paths.batch(clinicId, uuid), clinicId, uuid, latest: new Date(0) }]);
    expect(await cleanup({ hours: 1 })).toBe(1);
    later.mockRestore();
    expect(await storage.list(storage.paths.batch(clinicId, uuid))).toEqual([]);
  });
});
