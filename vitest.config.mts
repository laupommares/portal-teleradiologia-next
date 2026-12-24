import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

const env = {
  APP_URL: "https://portal.test",
  APP_TIMEZONE: "America/Argentina/Buenos_Aires",
  DATABASE_URL: "mysql://root:solo-local@127.0.0.1:3307/portal_test",
  REDIS_URL: "redis://127.0.0.1:6380/1",
  S3_ENDPOINT: "http://127.0.0.1:9100",
  S3_BUCKET: "portal-test",
  S3_ACCESS_KEY: "portal",
  S3_SECRET_KEY: "solo-local",
  ORTHANC_URL: "http://127.0.0.1:8043",
  ORTHANC_USER: "portal",
  ORTHANC_PASSWORD: "solo-local",
  MAIL_FROM_ADDRESS: "portal@example.test",
  SMTP_URL: "smtp://127.0.0.1:1026",
  OPERATOR_EMAILS: "operador@example.test",
};

const shared = { resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } } };

export default defineConfig({
  test: {
    projects: [
      { ...shared, test: { name: "unit", include: ["tests/unit/**/*.test.ts"], env } },
      { ...shared, test: { name: "integration", include: ["tests/integration/**/*.test.ts"], env, sequence: { groupOrder: 1 }, globalSetup: "tests/support/setup.ts", testTimeout: 30_000, hookTimeout: 30_000, maxWorkers: 4 } },
    ],
  },
});
