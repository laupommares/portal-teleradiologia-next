import { mkdtemp, mkdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { expect, type Browser, type Page } from "@playwright/test";

import { buildDicom, type DicomOptions } from "./dicom";

export const PASSWORD = "Demo1234";
const MAILPIT = "http://127.0.0.1:8026/api/v1";

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/auth/login");
  await page.locator("input[name=email]").fill(email);
  await page.locator("input[name=password]").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await page.waitForURL((url) => !url.pathname.startsWith("/auth"));
}

export async function open(browser: Browser, email: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  page.on("pageerror", (error) => expect.soft(error.message, "error en la página").toBe(""));
  await login(page, email);
  return page;
}

export const toast = (page: Page, message: string | RegExp) => expect(page.getByText(message).first()).toBeVisible();

export async function dicomFolder(files: (DicomOptions & { path: string })[]): Promise<string> {
  const root = join(await mkdtemp(join(tmpdir(), "portal-e2e-")), "Carpeta");
  for (const { path, ...options } of files) {
    const target = join(root, path);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, buildDicom(options));
  }
  return root;
}

/** Espera el correo en Mailpit, el buzón local de pruebas. */
export async function waitForMail(to: string, subject: string): Promise<string> {
  let text = "";
  await expect
    .poll(async () => {
      const query = encodeURIComponent(`to:"${to}" subject:"${subject}"`);
      const { messages } = (await (await fetch(`${MAILPIT}/search?query=${query}`)).json()) as { messages: { ID: string }[] };
      if (messages[0]) text = ((await (await fetch(`${MAILPIT}/message/${messages[0].ID}`)).json()) as { Text: string }).Text;
      return text;
    }, { timeout: 20_000 })
    .not.toBe("");
  return text;
}
