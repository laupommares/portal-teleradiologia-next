import { and, eq, isNotNull } from "drizzle-orm";

import { audit } from "../audit";
import { db, orthancStudies, studies, studyAttachments, studyDeletions, studyHistories, studyIncidences, studyReports } from "../db";
import { patientLock, studyLock, withLocks } from "../lock";
import { deleteOrthancStudy } from "../orthanc";
import type { JobMap } from "../queue";
import * as storage from "../storage";

type Data = JobMap["delete-study"];

export async function deleteStudy({ studyId, clinicId, userId }: Data) {
  const own = and(eq(studies.id, studyId), eq(studies.clinicId, clinicId), isNotNull(studies.deletingAt));
  const [study] = await db().select().from(studies).where(own);
  if (!study) return;
  const images = () => db().select().from(orthancStudies).where(and(eq(orthancStudies.studyId, studyId), eq(orthancStudies.clinicId, clinicId)));
  const locks = (await images()).map((image) => studyLock(image.studyInstanceUid));

  await withLocks([patientLock(clinicId, study.patientId), ...locks], async () => {
    for (const image of await images()) await deleteOrthancStudy(image.uid, image.studyInstanceUid);
    await storage.removePrefix(storage.paths.patient(clinicId, study.patientId));
    await storage.removePrefix(storage.paths.attachments(clinicId, studyId));
    await db().transaction(async (tx) => {
      await tx.insert(studyDeletions).values({ studyId, clinicId, doctorId: study.doctorId, status: study.status });
      const [history] = await tx.select({ id: studyHistories.id }).from(studyHistories).where(eq(studyHistories.studyId, studyId));
      if (history) await tx.delete(studyAttachments).where(eq(studyAttachments.historyId, history.id));
      for (const table of [studyHistories, orthancStudies, studyReports, studyIncidences]) await tx.delete(table).where(eq(table.studyId, studyId));
      await tx.delete(studies).where(own);
      await audit(tx, { userId, clinicId }, { action: "study.delete", entity: "study", entityId: studyId });
    });
  });
}

/** Agotados los reintentos, el estudio vuelve a quedar disponible. */
export async function deleteStudyFailed({ studyId, clinicId }: Data) {
  await db().update(studies).set({ deletingAt: null }).where(and(eq(studies.id, studyId), eq(studies.clinicId, clinicId)));
}
