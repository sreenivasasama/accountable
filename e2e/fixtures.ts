import { test as base, expect } from "@playwright/test";
import { today, webPort } from "./env";

// Every test fails on a console error or a request that leaves this computer's app.
export const test = base.extend<{ expectedErrors: RegExp[] }>({
  // A test that breaks a request on purpose names the console error it causes.
  expectedErrors: [],
  page: async ({ page, expectedErrors }, use) => {
    const problems: string[] = [];
    page.on("console", (m) => m.type() === "error" && problems.push(m.text()));
    page.on("pageerror", (e) => problems.push(e.message));
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.protocol.startsWith("http") && url.host !== `127.0.0.1:${webPort}`)
        problems.push(`external request: ${r.url()}`);
    });
    await page.clock.setFixedTime(new Date(`${today}T12:00:00`));
    await use(page);
    expect(problems.filter((p) => !expectedErrors.some((e) => e.test(p)))).toEqual([]);
  },
});

export { expect };
