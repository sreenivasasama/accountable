import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test } from "vitest";
import { ThemeToggle } from "./ThemeToggle";

afterEach(() => {
  cleanup();
  localStorage.clear();
  delete document.documentElement.dataset.theme;
});

const toggle = () => screen.getByRole("switch", { name: "Dark mode" });
const on = () => toggle().getAttribute("aria-checked");

test("shows the saved mode", () => {
  localStorage.setItem("theme", "dark");
  render(<ThemeToggle />);
  expect(on()).toBe("true");
});

test("switches by click, keyboard and its label", async () => {
  const user = userEvent.setup();
  render(<ThemeToggle />);
  expect(on()).toBe("false");

  await user.click(toggle());
  expect(on()).toBe("true");
  expect(document.documentElement.dataset.theme).toBe("dark");

  await user.keyboard(" ");
  expect(on()).toBe("false");
  await user.keyboard("{Enter}");
  expect(on()).toBe("true");

  await user.click(screen.getByText("Dark mode"));
  expect(on()).toBe("false");
  expect(localStorage.getItem("theme")).toBe("light");
});
