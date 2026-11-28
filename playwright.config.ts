import { loadEnvConfig } from "@next/env";
import { defineConfig, devices } from "@playwright/test";

import { E2E_BASE_URL, E2E_DATABASE_NAME, E2E_EMAIL_DISPATCH_SECRET } from "./tests/e2e/test-environment";

loadEnvConfig(process.cwd());

process.env.MONGODB_DB = E2E_DATABASE_NAME;

export default defineConfig({
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: false,
  globalSetup: "./tests/e2e/global-setup.ts",
  globalTeardown: "./tests/e2e/global-teardown.ts",
  outputDir: "test-results/artifacts",
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  reporter: [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]],
  retries: process.env.CI ? 2 : 0,
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: E2E_BASE_URL,
    reducedMotion: "reduce",
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
    video: "retain-on-failure",
  },
  webServer: {
    command: "pnpm exec next start --port 3100",
    env: {
      ...process.env,
      APP_URL: E2E_BASE_URL,
      AUTH_VERIFICATION_SECRET: "E2E-ONLY-VERIFICATION-SECRET-CHANGE-ME-000000000000000000000000",
      BREVO_API_KEY: "",
      BREVO_SENDER_EMAIL: "",
      BREVO_SENDER_NAME: "Bill Bee E2E",
      EMAIL_DISPATCH_SECRET: E2E_EMAIL_DISPATCH_SECRET,
      MONGODB_DB: E2E_DATABASE_NAME,
      TRUSTED_PROXY_HOPS: "0",
    },
    reuseExistingServer: false,
    timeout: 120_000,
    url: E2E_BASE_URL,
  },
  workers: 1,
});
