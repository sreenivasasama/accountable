import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig(
  // Not part of the app: the course, other people's work, mockups and generated files.
  globalIgnores([
    "course/",
    "community_contributions/",
    "docs/",
    "**/coverage/",
    "**/dist/",
    "test-results/",
    ".claude/",
    ".venv/",
  ]),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    rules: { complexity: ["error", 15] },
  },
  {
    files: ["frontend/src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ["*.{js,ts}", "e2e/**/*.ts", "frontend/vite.config.ts"],
    languageOptions: { globals: globals.node },
  },
);
