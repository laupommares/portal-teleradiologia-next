import { Readable } from "node:stream";
import { buffer } from "node:stream/consumers";

import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { DicomUnreadable, readDicomTags } from "@/server/dicom";
import { buildStudiesWorkbook, exportFileName } from "@/server/excel";
import { sanitizeReport } from "@/server/html";
import { contentDisposition, isSameOrigin } from "@/server/http";
import { batchNotice, studyFolder } from "@/server/jobs/upload";
import { renderMail } from "@/server/mail/templates";
import { renderReport, toContent } from "@/server/pdf";
import { slug } from "@/server/services/downloads";
import { isBatchUid, safeRelativePath } from "@/server/services/uploads";
import { dayLabel, periodRange, seenLabel } from "@/server/time";
import { guarded, matchesExtension } from "@/server/upload-stream";

import { buildDicom, newUid } from "../support/dicom";

describe("saneador de informes", () => {
  it("quita scripts, eventos, estilos y enlaces peligrosos", () => {
    const html = sanitizeReport('<div onclick="x()" style="color:red">Hola<script>alert(1)</script><img src=x onerror=1><a href="javascript:alert(1)">a</a></div>');
    expect(html).toBe('<div>Hola<a rel="nofollow">a</a></div>');
  });

  it("arma párrafos en la raíz, enlaza direcciones y agrega nofollow", () => {
    expect(sanitizeReport("Uno\n\nDos <strong>tres</strong>")).toBe("<p>Uno</p><p>Dos <strong>tres</strong></p>");
    expect(sanitizeReport("<div>Ver https://example.test/a.</div>")).toBe('<div>Ver <a href="https://example.test/a" rel="nofollow">https://example.test/a</a>.</div>');
    expect(sanitizeReport('<div><a href="https://example.test">https://example.test</a></div>')).toBe('<div><a href="https://example.test" rel="nofollow">https://example.test</a></div>');
  });

  it("no cambia al volver a guardar", () => {
    const once = sanitizeReport("<div><strong>Técnica</strong><br>TC &amp; RM &lt; 3 mm</div><ul><li>Uno</li></ul>");
    expect(sanitizeReport(once)).toBe(once);
  });
});

describe("PDF y Excel", () => {
  it("traduce formato, saltos y listas", () => {
    expect(toContent("<div><strong>Uno</strong> dos<br>tres</div><ol><li>a</li><li>b</li></ol>")).toEqual([
      { text: [{ bold: true, text: "Uno" }, { text: " dos" }, { text: "\n" }, { text: "tres" }], margin: [0, 0, 0, 0] },
      { ol: [{ stack: [{ text: [{ text: "a" }], margin: [0, 0, 0, 0] }] }, { stack: [{ text: [{ text: "b" }], margin: [0, 0, 0, 0] }] }], margin: [0, 2, 0, 6] },
    ]);
  });

  it("genera un PDF", async () => {
    const pdf = await renderReport({ patientName: "Ficticia Ñandú", content: "<div>Informe con <em>acentos</em> áéí</div>" });
    expect(pdf.subarray(0, 5).toString()).toBe("%PDF-");
  });

  it("genera la planilla con el formato de la referencia", async () => {
    const createdAt = new Date("2026-01-02T01:30:00Z");
    const base = { createdAt, patientName: "=FICTICIA^ALMA", type: "TC DE TORAX", deadline: null, doctorName: null, histories: 0 };
    const data = await buildStudiesWorkbook([{ ...base, id: 7, status: "rejected" }, { ...base, id: 8, status: "informed", histories: 1, doctorName: "Ana Demo" }]);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(data as unknown as ArrayBuffer);
    const sheet = workbook.getWorksheet("Estudios")!;
    expect(sheet.getRow(1).values).toEqual([, "Tiempo restante", "ID", "Fecha de subida", "Paciente", "Tipo de estudio", "Historia clínica", "Informe", "Médico"]);
    // 1:30 UTC es el día anterior en Buenos Aires.
    expect(sheet.getRow(2).values).toEqual([, "-", 7, new Date("2026-01-01T00:00:00Z"), "=Ficticia Alma", "TC de torax", "No", "Rechazado", "-"]);
    expect(sheet.getRow(3).getCell(7).value).toBe("Informado");
    expect(sheet.autoFilter).toBe("A1:H3");
    expect(exportFileName(createdAt)).toBe("estudios_2026-01-01_223000.xlsx");
  });
});

describe("DICOM", () => {
  const studyUid = newUid();
  it("lee las etiquetas aunque el archivo esté recortado", () => {
    const file = buildDicom({ patientId: "FIC-1", studyUid, patientName: "ÑANDÚ^ANA" });
    const expected = { patientId: "FIC-1", patientName: "ÑANDÚ^ANA", studyInstanceUid: studyUid };
    expect(readDicomTags(file)).toEqual(expected);
    expect(readDicomTags(file.subarray(0, file.length - 40))).toEqual(expected);
  });
  it("omite archivos sin paciente y rechaza los que no son DICOM", () => {
    expect(readDicomTags(buildDicom({ patientId: "FIC-1", studyUid, omitName: true }))).toBeNull();
    expect(() => readDicomTags(Buffer.from("esto no es una imagen"))).toThrow(DicomUnreadable);
  });
});

describe("archivos y rutas", () => {
  it("normaliza la ruta dentro del lote", () => {
    expect(safeRelativePath("Carpeta/Paciente/IM1")).toBe("Carpeta/Paciente/IM1.dcm");
    expect(safeRelativePath("Carpeta/IM1.DCM")).toBe("Carpeta/IM1.DCM");
    for (const path of ["../otro/IM1", "a/../../b", "", "a/\u0000b", `${"a".repeat(900)}`]) expect(safeRelativePath(path)).toBeNull();
    expect(isBatchUid("x/../y")).toBe(false);
    expect(studyFolder("Carpeta/Paciente/IM1.dcm")).toBe("Paciente");
    expect(studyFolder("Carpeta/IM1.dcm")).toBe("Carpeta");
  });

  it("corta archivos grandes, vacíos o con otro contenido", async () => {
    const rules = { maxBytes: 10, tooLarge: "grande", empty: "vacío", check: (head: Buffer) => (matchesExtension("pdf", head) ? null : "tipo") };
    const run = (text: string) => buffer(guarded(Readable.from(text ? [Buffer.from(text)] : []), rules));
    await expect(run("%PDF-1.7")).resolves.toHaveLength(8);
    await expect(run("%PDF-1.7 largo")).rejects.toThrow("grande");
    await expect(run("MZ ejecut")).rejects.toThrow("tipo");
    await expect(run("MZ")).rejects.toThrow("tipo");
    await expect(run("")).rejects.toThrow("vacío");
  });

  it("no permite inyectar encabezados con el nombre", () => {
    const value = contentDisposition("inline", 'a"\r\nX: 1ñ.pdf');
    expect(value).not.toMatch(/[\r\n]/);
    expect(value).toContain("filename*=UTF-8''a%22%0D%0AX%3A%201%C3%B1.pdf");
    expect(slug("Ñandú  Ángel")).toBe("nandu-angel");
  });

  it("acepta solo pedidos del mismo origen", () => {
    const request = (headers: Record<string, string>) => new Request("https://portal.test/x", { method: "POST", headers });
    expect(isSameOrigin(request({ origin: "https://portal.test", "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(isSameOrigin(request({ origin: "https://otro.test" }))).toBe(false);
    expect(isSameOrigin(request({ "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(isSameOrigin(request({}))).toBe(false);
  });
});

describe("fechas", () => {
  const now = new Date("2026-03-10T15:00:00Z");
  it("rotula días y lecturas en la zona del portal", () => {
    expect(dayLabel(new Date("2026-03-10T03:30:00Z"), now)).toBe("Hoy");
    expect(dayLabel(new Date("2026-03-10T02:30:00Z"), now)).toBe("Ayer");
    expect(dayLabel(new Date("2026-02-03T12:00:00Z"), now)).toBe("3 de febrero");
    expect(dayLabel(new Date("2025-02-03T12:00:00Z"), now)).toBe("3 de febrero de 2025");
    expect(seenLabel(null, now)).toBe("Enviado");
    expect(seenLabel(new Date("2026-03-01T12:05:00Z"), now)).toBe("Visto el 01/03 a las 09:05");
  });
  it("arma los períodos de lotes", () => {
    expect(periodRange("yesterday", now).map((date) => date.toISOString())).toEqual(["2026-03-09T03:00:00.000Z", "2026-03-10T02:59:59.999Z"]);
    expect(periodRange("week", now)[0].toISOString()).toBe("2026-03-09T03:00:00.000Z");
  });
});

describe("avisos y correos", () => {
  const file = (patientName: string, status = "complete", studiesByFile = 1) => ({ patientName, status, studiesByFile, alreadyRegistered: false, errorMessage: status === "fail" ? "Motivo." : null });
  const batch = { name: "Carpeta", errorMessage: null };
  it("resume el resultado del lote", () => {
    expect(batchNotice(batch, [file("A", "complete", 3)])).toEqual({ type: "info", title: "Estudios subidos", content: "Se agregaron 3 estudios." });
    expect(batchNotice(batch, [{ ...file("A"), alreadyRegistered: true }]).content).toBe("Se agregó 1 estudio. Algunos ya existían y solo se actualizaron sus datos.");
    expect(batchNotice(batch, [file("A"), ...["B", "C", "D", "E"].map((name) => file(name, "fail"))])).toEqual({ type: "warning", title: "Lote procesado con errores", content: "Se procesó 1 estudio; 4 con errores: B, C, D y 1 más." });
    expect(batchNotice(batch, [file("B", "fail")])).toEqual({ type: "error", title: "No se pudo procesar el lote", content: "No se pudo procesar el estudio de B. Motivo." });
    expect(batchNotice({ ...batch, errorMessage: "Sin DICOM." }, []).content).toBe("Lote Carpeta: Sin DICOM.");
  });
  it("escapa los datos en el HTML", () => {
    const mail = renderMail({ subject: "S", heading: "<b>x</b>", paragraphs: ['"&'], button: { label: "Ver", url: "https://portal.test/?a=1&b=2" } });
    expect(mail.html).not.toContain("<b>x</b>");
    expect(mail.text).toContain("Ver: https://portal.test/?a=1&b=2");
    expect(mail.text).toContain("Las respuestas a esta dirección no se reciben.");
  });
});
