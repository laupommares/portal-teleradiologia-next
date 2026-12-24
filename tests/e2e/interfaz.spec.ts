import { expect, test } from "@playwright/test";

import { login, open, toast } from "../support/browser";

test("marca configurable, menú lateral persistente y menú móvil", async ({ browser }) => {
  const page = await open(browser, "admin@norte.test");
  await expect(page).toHaveTitle(/Marca de prueba/);
  const accent = page.locator("nav > button");
  await expect(accent).toHaveCSS("background-color", "rgb(18, 52, 86)");
  const link = page.locator("nav").getByRole("link", { name: "Médicos" });
  await expect(link).toContainText("Médicos");
  const nav = page.locator("nav");
  await expect(nav).toHaveCSS("width", "220px");
  await accent.click();
  await expect(nav).toHaveCSS("width", "70px");
  await page.reload();
  await expect(nav).toHaveCSS("width", "70px");

  await page.setViewportSize({ width: 390, height: 800 });
  await expect(page.locator("nav")).toBeHidden();
  await page.locator("button", { hasText: "menu" }).first().click();
  await page.getByRole("link", { name: "Plantillas" }).click();
  await expect(page).toHaveURL(/\/admin\/templates$/);
});

test("notificaciones y cambio de contraseña desde el perfil", async ({ browser }) => {
  const page = await open(browser, "medico1@sur.test");
  await expect(page.locator("[data-unread]")).toBeVisible();
  await page.locator("[data-notifications]").click();
  await page.getByText("Notificaciones", { exact: true }).hover();
  await expect(page.locator("[data-unread]")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("[data-notifications]")).toBeVisible();
  await expect(page.locator("[data-unread]")).toHaveCount(0);
  await page.locator("[data-notifications]").click();
  await expect(async () => {
    const remove = page.locator("li button", { hasText: "close" }).first();
    if (await remove.isVisible()) await remove.click();
    await expect(page.getByText("No hay notificaciones.")).toBeVisible({ timeout: 1000 });
  }).toPass();

  await page.goto("/user-profile");
  await page.getByRole("button", { name: "Cambiar contraseña" }).click();
  const fill = async (current: string) => {
    await page.locator("input[name=current]").fill(current);
    await page.locator("input[name=password]").fill("Perfil1234");
    await page.locator("input[name=confirmation]").fill("Perfil1234");
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
  };
  await fill("equivocada");
  await expect(page.getByText("La contraseña actual es incorrecta.")).toBeVisible();
  await fill("Demo1234");
  await toast(page, "Contraseña actualizada.");
  await login(await (await browser.newContext()).newPage(), "medico1@sur.test", "Perfil1234");
});

test("reasignar con confirmación y eliminar varios", async ({ browser }) => {
  const page = await open(browser, "admin@norte.test");
  await page.goto("/admin/studies?status=uninformed&items_per_page=50");
  const id = await page.locator("[data-study]").nth(4).getAttribute("data-study");
  const row = page.locator(`[data-study="${id}"]`);
  await expect(row).toContainText("Médico Demo Dos");
  await row.locator("[data-row-menu]").click();
  await row.getByRole("button", { name: "Reasignar", exact: true }).click();
  await page.locator("[data-modal]").getByRole("button", { name: "Reasignar" }).click();
  await row.locator("[data-select] > button").click();
  await row.locator("li", { hasText: "Médico Demo Uno" }).click();
  await toast(page, "Estudio asignado.");
  await expect(row).toContainText("Médico Demo Uno");

  await page.goto("/admin/studies?status=rejected&items_per_page=50");
  const ids = (await page.locator("[data-study]").evaluateAll((rows) => rows.map((item) => item.getAttribute("data-study")!))).slice(-2);
  for (const target of ids) await page.locator(`[data-study="${target}"] input[type=checkbox]`).click();
  await expect(page.getByText("2 seleccionados")).toBeVisible();
  await page.getByRole("button", { name: "delete Eliminar" }).click();
  await expect(page.getByText("¿Eliminar 2 estudios?")).toBeVisible();
  await page.locator("[data-modal]").getByRole("button", { name: "Eliminar" }).click();
  for (const target of ids) await expect(page.locator(`[data-study="${target}"]`)).toHaveCount(0, { timeout: 30_000 });
});

test("aplicar una plantilla en el informe", async ({ browser }) => {
  const page = await open(browser, "medico2@norte.test");
  await page.goto("/studies?status=uninformed&items_per_page=50");
  await page.locator("[data-study]").nth(1).getByRole("link", { name: "Informar" }).click();
  await page.locator("[data-select=template] > button").click();
  await page.locator("[data-select=template] li", { hasText: "Resonancia de rodilla" }).click();
  await expect(page.locator("trix-editor")).toContainText("Meniscos y ligamentos conservados.");
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await toast(page, "Borrador guardado.");
  await page.reload();
  await expect(page.locator("trix-editor")).toContainText("Meniscos y ligamentos conservados.");
});

test("editar un médico y una plantilla", async ({ browser }) => {
  const page = await open(browser, "admin@norte.test");
  await page.goto("/admin/doctors");
  await page.locator("tr, [data-doctor]", { hasText: "medico3@norte.test" }).last().getByRole("button", { name: "Editar" }).click();
  const modal = page.locator("[data-modal]");
  await expect(modal.locator("input[name=email]")).toHaveValue("medico3@norte.test");
  await modal.locator("input[name=lastName]").fill("Apellido Editado");
  await modal.locator("button[type=submit]").click();
  await toast(page, "Médico actualizado.");
  await expect(page.getByText("Apellido Editado").first()).toBeVisible();

  await page.goto("/admin/templates");
  await page.locator("tr, [data-template]", { hasText: "Tomografía de tórax" }).last().getByRole("link", { name: "Editar" }).click();
  await expect(page.locator("trix-editor")).toContainText("Adquisición helicoidal");
  await page.getByLabel("Nombre").fill("Tomografía editada");
  await page.getByRole("button", { name: /Guardar/ }).click();
  await page.waitForURL("**/admin/templates");
  await expect(page.getByText("Tomografía editada").first()).toBeVisible();
});
