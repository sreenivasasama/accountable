import { request } from "@playwright/test";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { serverEnv } from "./env";
import { expect, test } from "./fixtures";

// Its own database and port, so it can stop the app and reset the data.
const env = {
  ...process.env,
  ...serverEnv,
  ACCOUNTABLE_DB: join(tmpdir(), "accountable-e2e", "restart.db"),
};
const port = 8011;
// Started directly rather than through `uv run`, so that stopping it stops the server itself.
const python = process.platform === "win32" ? ".venv/Scripts/python.exe" : ".venv/bin/python";
const seed = () => execFileSync("npm run seed", { env, shell: true });

async function start() {
  const server = spawn(
    python,
    ["-m", "uvicorn", "app.main:app", "--app-dir", "backend", "--port", String(port)],
    { env },
  );
  const api = await request.newContext({ baseURL: `http://127.0.0.1:${port}/api/` });
  await expect
    .poll(() =>
      api.get("health").then(
        (r) => r.ok(),
        () => false,
      ),
    )
    .toBe(true);
  return { server, api };
}

async function stop(server: ChildProcess) {
  const exited = new Promise((resolve) => server.once("exit", resolve));
  server.kill();
  await exited;
}

test("changes survive a restart, and the seed command brings back the samples", async () => {
  seed();
  const names = async (api: Awaited<ReturnType<typeof start>>["api"]) =>
    (await (await api.get("organizations")).json()).map((o: { name: string }) => o.name);

  let app = await start();
  const samples = await names(app.api);
  const [first] = await (await app.api.get("organizations")).json();
  await app.api.delete(`organizations/${first.id}`);
  await app.api.post("organizations", { data: { name: "Kept after restart" } });
  const changed = await names(app.api);
  await stop(app.server);

  app = await start();
  expect(await names(app.api)).toEqual(changed);
  seed();
  expect(await names(app.api)).toEqual(samples);
  await stop(app.server);
});
