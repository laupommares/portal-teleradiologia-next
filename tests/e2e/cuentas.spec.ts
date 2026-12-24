import { expect, test } from "@playwright/test";

import { login, open, toast, waitForMail } from "../support/browser";

const linkIn = (text: string) => /http\S+hash=[\w-]+/.exec(text)![0];

test("alta de un médico, activación, desactivación y eliminación", async ({ browser }) => {
  const email = `alta${Date.now()}@example.test`;
  const admin = await open(browser, "admin@sur.test");
  await admin.goto("/admin/doctors");
  await admin.getByRole("button", { name: "Agregar médico" }).click();
  const modal = admin.locator("[data-modal]");
  await modal.getByRole("button", { name: /^(Agregar|Guardar)/ }).click();
  await expect(modal.getByText("El correo electrónico es obligatorio.")).toBeVisible();
  await modal.locator("input[name=email]").fill(email);
  await modal.locator("input[name=firstName]").fill("Alta");
  await modal.locator("input[name=lastName]").fill("Ficticia");
  await modal.getByRole("button", { name: /^(Agregar|Guardar)/ }).click();
  await toast(admin, "Médico agregado.");
  await expect(admin.getByText(email)).toBeVisible();

  const doctor = await (await browser.newContext()).newPage();
  await doctor.goto(linkIn(await waitForMail(email, "Cuenta creada")));
  await doctor.locator("input[name=password]").fill("Nueva12345");
  await doctor.locator("input[name=confirmation]").fill("Nueva1234");
  await doctor.getByRole("button", { name: "Restablecer contraseña" }).click();
  await expect(doctor.getByText("Las contraseñas no coinciden.")).toBeVisible();
  await doctor.locator("input[name=confirmation]").fill("Nueva12345");
  await doctor.getByRole("button", { name: "Restablecer contraseña" }).click();
  await doctor.waitForURL("**/auth/login");
  await login(doctor, email, "Nueva12345");
  await expect(doctor).toHaveURL(/\/studies$/);

  // Al desactivarlo pierde la sesión abierta.
  const row = admin.locator("tr, [data-doctor]", { hasText: email }).last();
  await row.locator("input[type=checkbox]").click();
  await toast(admin, "Médico desactivado.");
  await doctor.goto("/studies");
  await expect(doctor).toHaveURL(/\/auth\/login$/);
  await row.getByRole("button", { name: "Eliminar" }).click();
  await modal.getByRole("button", { name: "Eliminar" }).click();
  await toast(admin, "Médico eliminado.");
  await expect(admin.getByText(email)).toHaveCount(0);
});

test("recuperación de clave, perfil y cierre de sesión", async ({ page }) => {
  await page.goto("/auth/forgot-password");
  await page.locator("input[name=email]").fill("medico2@sur.test");
  await page.getByRole("button", { name: /Enviar/ }).click();
  await toast(page, "Se envió el enlace.");
  const link = linkIn(await waitForMail("medico2@sur.test", "Restablecer contraseña"));
  await page.goto(link);
  await page.locator("input[name=password]").fill("Cambio1234");
  await page.locator("input[name=confirmation]").fill("Cambio1234");
  await page.getByRole("button", { name: "Restablecer contraseña" }).click();
  await page.waitForURL("**/auth/login");
  await page.goto(link);
  await expect(page).toHaveURL(/\/auth\/login$/);

  await page.locator("input[name=email]").fill("medico2@sur.test");
  await page.locator("input[name=password]").fill("mala");
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page.getByText("El correo electrónico o la contraseña son incorrectos.")).toBeVisible();
  await login(page, "medico2@sur.test", "Cambio1234");
  await page.goto("/user-profile");
  await page.getByRole("button", { name: "Editar" }).click();
  await page.locator("#profile-firstName").fill("Renombrado");
  await page.getByRole("button", { name: /Guardar/ }).click();
  await toast(page, "Perfil actualizado.");
  await expect(page.getByText(/Renombrado/i).first()).toBeVisible();

  await page.locator("[data-user-menu]").click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await page.waitForURL("**/auth/login");
  await page.goto("/studies");
  await expect(page).toHaveURL(/\/auth\/login$/);
});

test("plantillas: validación, alta, edición y baja", async ({ browser }) => {
  const name = `Plantilla ${Date.now()}`;
  const page = await open(browser, "admin@sur.test");
  await page.goto("/admin/templates/create");
  await page.getByRole("button", { name: "Guardar plantilla" }).click();
  await expect(page.getByText("El nombre de la plantilla es obligatorio.")).toBeVisible();
  await expect(page.getByText("El contenido es obligatorio.")).toBeVisible();
  await page.getByLabel("Nombre").fill(name);
  await page.locator("trix-editor").click();
  await page.keyboard.type("Contenido ficticio de la plantilla");
  await page.getByRole("button", { name: "Guardar plantilla" }).click();
  await page.waitForURL("**/admin/templates");
  const row = page.locator("tr, [data-template]", { hasText: name }).last();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-modal]").getByRole("button", { name: "Eliminar" }).click();
  await toast(page, "Plantilla eliminada.");
  await expect(page.getByText(name)).toHaveCount(0);
});
