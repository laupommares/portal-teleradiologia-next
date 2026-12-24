import dicomParser from "dicom-parser";

export const DICOM_HEAD_BYTES = 8 * 1024 * 1024;

export type DicomTags = { patientName: string; patientId: string; studyInstanceUid: string };

export class DicomUnreadable extends Error {}

/** Etiquetas principales, o null si falta alguna (por ejemplo, un DICOMDIR). Falla si no es DICOM. */
export function readDicomTags(head: Buffer): DicomTags | null {
  let data: dicomParser.DataSet;
  try {
    data = dicomParser.parseDicom(new Uint8Array(head), { untilTag: "x0020000d" });
  } catch (error) {
    // Con el archivo recortado puede fallar más adelante: sirve lo que ya se leyó.
    const partial = (error as { dataSet?: dicomParser.DataSet }).dataSet;
    if (!partial) throw new DicomUnreadable("Archivo DICOM no válido");
    data = partial;
  }
  const charset = data.string("x00080005") ?? "";
  const text = (tag: string) => {
    const element = data.elements[tag];
    if (!element?.length) return "";
    const bytes = Buffer.from(data.byteArray.buffer, data.byteArray.byteOffset + element.dataOffset, element.length);
    return bytes.toString(/192/.test(charset) ? "utf8" : "latin1").replace(/\0/g, "").trim();
  };
  const tags = { patientName: text("x00100010"), patientId: text("x00100020"), studyInstanceUid: text("x0020000d") };
  return tags.patientName && tags.patientId && /^[\d.]{1,64}$/.test(tags.studyInstanceUid) ? tags : null;
}
