const LONG = new Set(["OB", "OW", "SQ", "UN", "UT"]);

function element(group: number, tag: number, vr: string, value: string | Buffer): Buffer {
  let body = typeof value === "string" ? Buffer.from(value, "utf8") : value;
  if (body.length % 2) body = Buffer.concat([body, Buffer.from(vr === "UI" ? [0] : [0x20])]);
  const header = Buffer.alloc(LONG.has(vr) ? 12 : 8);
  header.writeUInt16LE(group, 0);
  header.writeUInt16LE(tag, 2);
  header.write(vr, 4, "latin1");
  if (LONG.has(vr)) header.writeUInt32LE(body.length, 8);
  else header.writeUInt16LE(body.length, 6);
  return Buffer.concat([header, body]);
}

const u16 = (value: number) => {
  const buffer = Buffer.alloc(2);
  buffer.writeUInt16LE(value);
  return buffer;
};

let counter = 0;
export const newUid = () => `1.2.826.0.1.3680043.10.9999.${Date.now()}.${process.pid}.${++counter}`;

export type DicomOptions = { patientId: string; patientName?: string; studyUid: string; description?: string; birthDate?: string; sex?: string; omitName?: boolean };

/** Imagen DICOM mínima y válida (8×8, sin comprimir) con un paciente ficticio. */
export function buildDicom({ patientId, patientName = "FICTICIA^ALMA", studyUid, description = "TC DE TORAX", birthDate = "19800201", sex = "F", omitName }: DicomOptions): Buffer {
  const [sopClass, instance, syntax] = ["1.2.840.10008.5.1.4.1.1.7", newUid(), "1.2.840.10008.1.2.1"];
  const meta = Buffer.concat([
    element(2, 1, "OB", Buffer.from([0, 1])),
    element(2, 2, "UI", sopClass),
    element(2, 3, "UI", instance),
    element(2, 0x10, "UI", syntax),
    element(2, 0x12, "UI", "1.2.826.0.1.3680043.10.9999.1"),
  ]);
  const length = Buffer.alloc(4);
  length.writeUInt32LE(meta.length);
  return Buffer.concat([
    Buffer.alloc(128),
    Buffer.from("DICM"),
    element(2, 0, "UL", length),
    meta,
    element(8, 5, "CS", "ISO_IR 192"),
    element(8, 0x16, "UI", sopClass),
    element(8, 0x18, "UI", instance),
    element(8, 0x20, "DA", "20260102"),
    element(8, 0x60, "CS", "OT"),
    element(8, 0x1030, "LO", description),
    ...(omitName ? [] : [element(0x10, 0x10, "PN", patientName)]),
    element(0x10, 0x20, "LO", patientId),
    element(0x10, 0x30, "DA", birthDate),
    element(0x10, 0x40, "CS", sex),
    element(0x20, 0xd, "UI", studyUid),
    element(0x20, 0xe, "UI", newUid()),
    element(0x20, 0x10, "SH", "FIC1"),
    element(0x20, 0x11, "IS", "1"),
    element(0x20, 0x13, "IS", "1"),
    element(0x28, 2, "US", u16(1)),
    element(0x28, 4, "CS", "MONOCHROME2"),
    element(0x28, 0x10, "US", u16(8)),
    element(0x28, 0x11, "US", u16(8)),
    element(0x28, 0x100, "US", u16(8)),
    element(0x28, 0x101, "US", u16(8)),
    element(0x28, 0x102, "US", u16(7)),
    element(0x28, 0x103, "US", u16(0)),
    element(0x7fe0, 0x10, "OB", Buffer.alloc(64, 128)),
  ]);
}
