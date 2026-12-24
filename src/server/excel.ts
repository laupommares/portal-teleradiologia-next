import ExcelJS from "exceljs";

import { formatPatientName } from "@/lib/patient-name";
import { formatStudyType, remainingTime, type StudyStatus } from "@/lib/study";

import { local } from "./time";

type Row = { id: number; createdAt: Date; patientName: string; type: string | null; status: StudyStatus; deadline: Date | null; doctorName: string | null; histories: number };

const COLUMNS: [string, number][] = [
  ["Tiempo restante", 10], ["ID", 8], ["Fecha de subida", 12], ["Paciente", 38],
  ["Tipo de estudio", 30], ["Historia clínica", 18], ["Informe", 16], ["Médico", 26],
];
const REPORT: Partial<Record<StudyStatus, string>> = { informed: "Informado", rejected: "Rechazado", incidence: "Rechazado" };
const THIN = { style: "thin" } as const;

export const exportFileName = (now = new Date()) => `estudios_${local(now).toFormat("yyyy-MM-dd_HHmmss")}.xlsx`;

export async function buildStudiesWorkbook(rows: Row[], now = new Date()): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Estudios", { views: [{ state: "frozen", ySplit: 1 }] });
  sheet.columns = COLUMNS.map(([header, width]) => ({ header, width }));
  for (const row of rows) {
    const day = local(row.createdAt);
    sheet.addRow([
      remainingTime(row.status, row.deadline, now),
      row.id,
      new Date(Date.UTC(day.year, day.month - 1, day.day)),
      formatPatientName(row.patientName),
      formatStudyType(row.type),
      row.histories > 0 ? "Sí" : "No",
      REPORT[row.status] ?? "-",
      row.doctorName ?? "-",
    ]);
  }
  sheet.getColumn(3).numFmt = "dd/mm/yyyy";
  sheet.eachRow((row, index) =>
    row.eachCell((cell, column) => {
      cell.border = { top: THIN, left: THIN, bottom: THIN, right: THIN };
      if (index === 1) {
        cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
        cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF04798B" } };
        cell.alignment = { horizontal: "center", vertical: "middle" };
      } else if (column !== 4) {
        cell.alignment = { horizontal: "center" };
      }
    }),
  );
  sheet.getRow(1).height = 22;
  if (rows.length) sheet.autoFilter = `A1:H${rows.length + 1}`;
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
