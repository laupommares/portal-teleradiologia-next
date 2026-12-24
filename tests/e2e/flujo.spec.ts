import { readFile } from "node:fs/promises";

import { expect, test } from "@playwright/test";

import { dicomFolder, open, toast, waitForMail } from "../support/browser";
import { newUid } from "../support/dicom";

test("de la carga del estudio a la descarga del informe finalizado", async ({ browser }) => {
  const stamp = String(Date.now()).slice(-7);
  const patient = `Recorrido${stamp} Ana`;
  const admin = await open(browser, "admin@norte.test");
  await expect(admin).toHaveURL(/\/admin$/);

  // Centro: sube la carpeta y espera el procesamiento.
  await admin.goto("/admin/upload-studies");
  const studyUid = newUid();
  const base = { patientId: `E2E-${stamp}`, patientName: `RECORRIDO${stamp}^ANA`, studyUid };
  await admin.locator("input[type=file]").setInputFiles(await dicomFolder([{ ...base, path: "Paciente/IM1" }, { ...base, path: "Paciente/IM2.dcm" }]));
  await admin.getByRole("button", { name: "Subir carpeta" }).click();
  await toast(admin, "Archivos subidos. Se enviará una notificación");
  await expect(async () => {
    await admin.goto("/admin/batch-studies/status");
    await expect(admin.getByText("Completado").first()).toBeVisible({ timeout: 1500 });
  }).toPass({ timeout: 40_000 });
  await admin.goto("/admin/studies");
  const row = admin.locator("[data-study]", { hasText: patient });
  await expect(row).toContainText("TC de torax");

  // Historia clínica con un adjunto.
  await row.getByRole("button", { name: "Agregar" }).click();
  await admin.locator("textarea[name=description]").fill("Dolor torácico. Texto ficticio.");
  await admin.getByText("Adjuntar archivos").click();
  await admin.locator("input[type=file]").setInputFiles({ name: "orden.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 ficticio") });
  await admin.getByRole("button", { name: "Guardar", exact: true }).click();
  await toast(admin, "Historia clínica guardada.");

  // Asignación.
  await row.getByText("Seleccionar").click();
  await row.locator("li", { hasText: "Médico Demo Uno" }).click();
  await toast(admin, "Estudio asignado.");
  const id = (await row.getAttribute("data-study"))!;
  expect(await waitForMail("medico1@norte.test", "Nuevo estudio asignado")).toContain("/reports/create/");

  // Médico: imágenes, borrador e informe.
  const doctor = await open(browser, "medico1@norte.test");
  await doctor.goto("/studies");
  const own = doctor.locator(`[data-study="${id}"]`);
  await expect(own).toContainText("1 d 23 h");
  await own.getByRole("link", { name: "Informar" }).click();
  await expect(doctor.getByText("Dolor torácico. Texto ficticio.")).toBeVisible();
  const href = (await doctor.getByRole("link", { name: "orden.pdf" }).getAttribute("href"))!;
  expect(await (await doctor.request.get(href)).text()).toContain("%PDF-1.4");
  await doctor.locator("trix-editor").click();
  await doctor.keyboard.type("Pulmones sin hallazgos. Informe ficticio.");
  await doctor.getByRole("button", { name: "Guardar borrador" }).click();
  await toast(doctor, "Borrador guardado.");
  expect((await admin.request.get(`/study/${id}/report/pdf`)).status()).toBe(404);
  await doctor.getByRole("button", { name: "Finalizar informe" }).first().click();
  await doctor.locator("[data-modal]").getByRole("button", { name: /Finalizar/ }).click();
  await doctor.waitForURL("**/studies");

  // Centro: aviso, correo y descarga del informe.
  expect(await waitForMail("admin@norte.test", "Estudio informado")).toContain(`/study/`);
  await admin.goto("/admin/studies?status=informed");
  await expect(row.getByRole("link", { name: "Ver informe" })).toBeVisible();
  const pdf = await admin.request.get(`/study/${id}/report/pdf`);
  expect(pdf.headers()["content-type"]).toBe("application/pdf");
  expect((await pdf.body()).subarray(0, 5).toString()).toBe("%PDF-");
  const zip = await (await admin.request.get(`/study/${id}/dicom/download`)).body();
  expect(zip.subarray(0, 2).toString()).toBe("PK");
  for (const name of ["Paciente/IM1.dcm", "Paciente/IM2.dcm"]) expect(zip.toString("latin1")).toContain(name);

  // Planilla.
  const [download] = await Promise.all([admin.waitForEvent("download"), admin.getByRole("button", { name: "Exportar a Excel" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^estudios_\d{4}-\d\d-\d\d_\d{6}\.xlsx$/);
  expect((await readFile(await download.path())).subarray(0, 2).toString()).toBe("PK");

  // Revisión y eliminación.
  await row.locator("[data-row-menu]").click();
  await row.getByRole("button", { name: "Solicitar revisión", exact: true }).click();
  await admin.locator("[data-modal]").getByRole("button", { name: "Solicitar revisión" }).click();
  await toast(admin, "Revisión solicitada.");
  await admin.goto("/admin/studies");
  await row.locator("[data-row-menu]").click();
  await row.getByRole("button", { name: "Eliminar", exact: true }).click();
  await admin.locator("[data-modal]").getByRole("button", { name: "Eliminar" }).click();
  await toast(admin, "Eliminando el estudio.");
  await toast(admin, "Estudio eliminado.");
  await expect(row).toHaveCount(0);
});
