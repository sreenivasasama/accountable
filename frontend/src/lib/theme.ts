export type Theme = "light" | "dark";

const KEY = "theme";

/** The saved mode. Anything missing, invalid or unreadable means light. */
export function readTheme(): Theme {
  try {
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
}

/** Shows the mode now and remembers it, if the browser allows. */
export function chooseTheme(theme: Theme) {
  applyTheme(theme);
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    // Storage is blocked or full. The mode still applies until the page is closed.
  }
}
