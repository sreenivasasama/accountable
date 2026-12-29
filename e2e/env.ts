import { tmpdir } from "node:os";
import { join } from "node:path";

// The end-to-end tests use their own ports, database and date.
export const apiPort = 8010;
export const webPort = 5183;
export const today = "2026-06-15";

export const serverEnv = {
  ACCOUNTABLE_DB: join(tmpdir(), "accountable-e2e", "accountable.db"),
  ACCOUNTABLE_TODAY: today,
  ACCOUNTABLE_API_PORT: String(apiPort),
  ACCOUNTABLE_WEB_PORT: String(webPort),
};
