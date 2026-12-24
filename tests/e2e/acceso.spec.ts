import { expect, test, type Page } from "@playwright/test";

import { open } from "../support/browser";

const studyIds = (page: Page) => page.locator("[data-study]").evaluateAll((rows) => rows.map((row) => row.getAttribute("data-study")!));

test("sin sesión, las pantallas llevan al login y los datos responden 401", async ({ page, request }) => {
  for (const path of ["/", "/admin", "/admin/studies", "/doctor", "/studies", "/user-profile", "/reports/create/1", "/queues"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/auth\/login$/);
  }
  for (const path of ["/notifications", "/admin/studies/export", "/study/1/dicom/download", "/study/1/attachments/1", "/visor/dicom-web/studies"]) {
    expect((await request.get(path)).status(), path).toBe(401);
  }
  const headers = { origin: "http://localhost:3200" };
  expect((await request.post("/upload/batch-complete", { headers, data: {} })).status()).toBe(401);
  expect((await request.post("/upload/batch-complete", { headers: { origin: "https://otro.test" }, data: {} })).status()).toBe(403);
  const home = await request.get("/auth/login");
  expect(home.headers()["x-robots-tag"]).toBe("noindex, nofollow, noarchive");
  expect(home.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect((await request.get("/no-existe")).status()).toBe(404);
});

test("un médico no entra a la administración ni a estudios ajenos", async ({ browser }) => {
  const [doctor, other] = await Promise.all([open(browser, "medico1@norte.test"), open(browser, "medico2@norte.test")]);
  for (const path of ["/admin", "/admin/studies", "/admin/doctors", "/admin/templates", "/admin/templates/create", "/admin/templates/edit/1", "/admin/upload-studies", "/admin/batch-studies/status"]) {
    await doctor.goto(path);
    await expect(doctor, path).toHaveURL(/\/studies$/);
  }
  const headers = { origin: "http://localhost:3200" };
  expect((await doctor.request.get("/admin/studies/export")).status()).toBe(403);
  expect((await doctor.request.post("/upload/chunked", { headers, data: "x" })).status()).toBe(403);
  expect((await doctor.request.post("/study/1/attachments", { headers, data: "x" })).status()).toBe(403);
  expect((await doctor.goto("/queues"))!.status()).toBe(404);

  await other.goto("/studies?status=informed");
  const [id] = await studyIds(other);
  expect((await other.request.get(`/study/${id}/report/pdf`)).status()).toBe(200);
  expect((await doctor.request.get(`/study/${id}/report/pdf`)).status()).toBe(404);
  await other.goto("/studies?status=uninformed");
  const [draft] = await studyIds(other);
  expect((await doctor.goto(`/reports/create/${draft}`))!.status()).toBe(404);
});

test("una empresa no ve ni modifica datos de otra", async ({ browser }) => {
  const [north, south] = await Promise.all([open(browser, "admin@norte.test"), open(browser, "admin@sur.test")]);
  await north.goto("/admin/studies?status=informed&items_per_page=15");
  await south.goto("/admin/studies");
  const [ids, own] = [await studyIds(north), await studyIds(south)];
  expect(own).toHaveLength(9);
  expect(own.filter((id) => ids.includes(id))).toEqual([]);
  for (const path of [`/study/${ids[0]}/report/pdf`, `/study/${ids[0]}/dicom/download`]) expect((await south.request.get(path)).status()).toBe(404);
  const headers = { origin: "http://localhost:3200", "x-file-name": "a.pdf", "content-type": "application/octet-stream" };
  expect((await south.request.post(`/study/${ids[0]}/attachments`, { headers, data: "%PDF-1.4" })).status()).toBe(404);
  expect((await south.goto("/admin/templates/edit/1"))!.status()).toBe(404);
  await south.goto("/admin/doctors");
  await expect(south.getByText("medico1@sur.test")).toBeVisible();
  await expect(south.getByText("@norte.test")).toHaveCount(0);
  expect((await south.goto("/queues"))!.status()).toBe(200);
  await expect(south.getByRole("heading", { name: "Trabajos fallidos" })).toBeVisible();
});
