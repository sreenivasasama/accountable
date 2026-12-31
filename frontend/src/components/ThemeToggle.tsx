import { Switch } from "radix-ui";
import { useState } from "react";
import { chooseTheme, readTheme } from "../lib/theme";
import styles from "./Layout.module.css";

export function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme);
  return (
    <label className={styles.toggle} htmlFor="dark-mode">
      Dark mode
      <Switch.Root
        id="dark-mode"
        className={styles.switch}
        checked={theme === "dark"}
        onCheckedChange={(dark) => {
          const next = dark ? "dark" : "light";
          chooseTheme(next);
          setTheme(next);
        }}
      >
        <Switch.Thumb className={styles.thumb} />
      </Switch.Root>
    </label>
  );
}
