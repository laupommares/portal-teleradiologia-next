import { defineConfig } from "@playwright/test";

import { e2eEnv } from "./tests/support/e2e-env";

// Requiere `npm run infra` y `npm run build`. Usa base, Redis y archivos propios.
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  workers: 5,
  fullyParallel: true,
  reporter: "list",
  use: { actionTimeout: 10_000, navigationTimeout: 20_000, baseURL: e2eEnv.APP_URL, channel: "chrome", locale: "es-AR", viewport: { width: 1440, height: 900 }, trace: "retain-on-failure" },
  webServer: [
    {
      command: "npx tsx tests/support/e2e-setup.ts && npx next start -p 3200",
      url: `${e2eEnv.APP_URL}/up`,
      env: e2eEnv,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
});
