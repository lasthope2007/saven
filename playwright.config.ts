import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  timeout: 320000,
  expect: { timeout: 20000 },
  use: {
    actionTimeout: 20000,
    baseURL: "http://localhost:3117",
    channel: "chrome",
    headless: true,
  },
  reporter: "list",
});
