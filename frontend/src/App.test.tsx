import { act, cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { fakeApi } from "./testing/api";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("the app starts with the sidebar, and says when a page does not exist", async () => {
  fakeApi({});
  window.history.pushState({}, "", "/nowhere");
  document.body.innerHTML = '<div id="root"></div>';
  await act(async () => void (await import("./main")));
  expect(screen.getByText("That page does not exist.")).toBeTruthy();
  expect(screen.getByRole("link", { name: "Pipeline" })).toBeTruthy();
});
