import { defineConfig } from "@playwright/test";
import { apiPort, serverEnv, today, webPort } from "./e2e/env";

export default defineConfig({
  testDir: "e2e",
  // One database is shared, so tests run one at a time.
  workers: 1,
  // CI also writes an HTML report, which the workflow uploads when a run fails.
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://127.0.0.1:${webPort}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
  },
  metadata: { today },
  webServer: [
    {
      command: `npm run seed && uv run uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port ${apiPort}`,
      url: `http://127.0.0.1:${apiPort}/api/health`,
      env: serverEnv,
      reuseExistingServer: false,
    },
    {
      command: "npm run dev:web",
      url: `http://127.0.0.1:${webPort}`,
      env: serverEnv,
      reuseExistingServer: false,
    },
  ],
});
