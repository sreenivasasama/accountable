import { afterEach, expect, test, vi } from "vitest";
import { chooseTheme, readTheme } from "./theme";

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

test("the mode is light until dark is saved", () => {
  expect(readTheme()).toBe("light");
  localStorage.setItem("theme", "purple");
  expect(readTheme()).toBe("light");
  localStorage.setItem("theme", "dark");
  expect(readTheme()).toBe("dark");
});

test("choosing a mode applies it to the page and saves it", () => {
  chooseTheme("dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(readTheme()).toBe("dark");
  chooseTheme("light");
  expect(document.documentElement.dataset.theme).toBe("light");
  expect(readTheme()).toBe("light");
});

test("unavailable storage means light, and a mode can still be chosen", () => {
  const blocked = () => {
    throw new Error("blocked");
  };
  vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked, clear: () => {} });
  expect(readTheme()).toBe("light");
  chooseTheme("dark");
  expect(document.documentElement.dataset.theme).toBe("dark");
});
