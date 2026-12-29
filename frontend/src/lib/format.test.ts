import { expect, test } from "vitest";
import { money, parseMoney, shortMoney } from "./format";

test("money carries its currency and shows cents only when needed", () => {
  expect(money(1250000)).toBe("US$12,500");
  expect(money(1250050)).toBe("US$12,500.50");
  expect(money(0)).toBe("US$0");
});

test("short and typed amounts", () => {
  expect(shortMoney(1_140_000)).toBe("US$11k");
  expect(shortMoney(50_000)).toBe("US$500");
  expect(parseMoney("12,500.5")).toBe(1250050);
  expect(parseMoney("0")).toBe(0);
  for (const bad of ["", "-1", "1.234", "abc"]) expect(parseMoney(bad)).toBeNull();
});
