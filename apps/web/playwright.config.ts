import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
const port = Number(process.env.TEMPLORA_TEST_PORT ?? 4173);
const chrome =
  process.env.TEMPLORA_BROWSER_PATH ??
  "C:/Program Files/Google/Chrome/Application/chrome.exe";
export default defineConfig({
  testDir: "./e2e",
  testMatch: "**/*.pw.ts",
  outputDir: "../../artifacts/playwright",
  workers: 1,
  use: {
    baseURL: process.env.TEMPLORA_DEV
      ? "http://127.0.0.1:5173"
      : "http://127.0.0.1:" + port,
    launchOptions: existsSync(chrome) ? { executablePath: chrome } : {},
  },
  webServer: process.env.TEMPLORA_DEV
    ? undefined
    : {
        reuseExistingServer: true,
        command:
          "node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port " +
          port +
          " --strictPort",
        url: "http://127.0.0.1:" + port,
      },
});
