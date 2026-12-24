import { expect, test } from "@playwright/test";

import { open, toast } from "../support/browser";

test("filtros, orden, paginación y asignación múltiple", async ({ browser }) => {
  const page = await open(browser, "admin@sur.test");
  await page.goto("/admin/studies");
  await expect(page.locator("[data-total]")).toHaveText("9 estudios");
  await page.locator("[data-select=status] > button").click();
  await page.locator("[data-select=status] li", { hasText: "Sin asignar" }).click();
  await page.getByRole("button", { name: "Filtrar", exact: false }).first().click();
  await expect(page).toHaveURL(/status=unassigned/);
  await expect(page.locator("[data-total]")).toHaveText("2 estudios");
  await page.getByRole("button", { name: "Paciente" }).click();
  await expect(page).toHaveURL(/sort_by=patient_name&sort_direction=asc/);

  await page.locator("[data-select-page]").click();
  await expect(page.getByText("2 seleccionados")).toBeVisible();
  await page.getByRole("button", { name: "Asignar médico" }).click();
  const modal = page.locator("[data-modal]");
  await modal.getByRole("button", { name: "Asignar", exact: true }).click();
  await expect(modal.getByText("El médico es obligatorio.")).toBeVisible();
  await modal.locator("[data-select] > button").click();
  await modal.locator("li", { hasText: "Médico Demo Uno" }).click();
  await modal.getByRole("button", { name: "Asignar", exact: true }).click();
  await toast(page, "2 estudios asignados.");
  await expect(page.getByText("No hay estudios para mostrar.")).toBeVisible();

  const north = await open(browser, "admin@norte.test");
  await north.goto("/admin/studies?items_per_page=15&page=2");
  await expect(north.locator("[data-study]")).toHaveCount(15);
  await north.goto("/admin/studies?items_per_page=15&page=99");
  await expect(north.locator("[data-study]").first()).toBeVisible();
});

test("el médico conversa y rechaza; el centro ve el motivo", async ({ browser }) => {
  const doctor = await open(browser, "medico2@norte.test");
  await doctor.goto("/studies?status=uninformed&items_per_page=50");
  const row = doctor.locator("[data-study]").last();
  const id = await row.getAttribute("data-study");
  await row.locator("[data-row-menu]").click();
  await row.getByRole("button", { name: "Incidencias", exact: true }).click();
  await doctor.locator("textarea[name=incidence]").fill("Consulta ficticia");
  await doctor.keyboard.press("Enter");
  await expect(doctor.locator("[data-incidence]", { hasText: "Consulta ficticia" })).toContainText("Enviado");
  await doctor.keyboard.press("Escape");
  await doctor.locator(`[data-study="${id}"]`).getByRole("button", { name: "Rechazar" }).click();
  const modal = doctor.locator("[data-modal]");
  await modal.getByRole("button", { name: "Rechazar" }).click();
  await expect(modal.getByText("Indicar el motivo del rechazo.")).toBeVisible();
  await modal.locator("textarea").fill("Imágenes incompletas");
  await modal.getByRole("button", { name: "Rechazar" }).click();
  await toast(doctor, "Estudio rechazado.");
  await expect(doctor.locator(`[data-study="${id}"]`)).toHaveCount(0);

  const admin = await open(browser, "admin@norte.test");
  await admin.goto("/admin/studies?status=rejected&items_per_page=50");
  const rejected = admin.locator(`[data-study="${id}"]`);
  await rejected.locator("[data-row-menu]").click();
  await rejected.getByRole("button", { name: "Incidencias", exact: true }).click();
  await expect(admin.getByText("Imágenes incompletas")).toBeVisible();
});
