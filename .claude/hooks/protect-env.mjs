// PreToolUse hook: blocks edits to .env and its variants (.env.example is fine). Exit code 2
// stops the tool call. For shell commands it blocks any that name .env, because a command can
// write a file in too many ways to tell which ones only read it.
import { readFileSync } from "node:fs";

const { tool_input: toolInput } = JSON.parse(readFileSync(0, "utf8"));

const isEnvName = (name) => /^\.env(\..+)?$/i.test(name) && name.toLowerCase() !== ".env.example";

const path = toolInput.file_path ?? toolInput.notebook_path;
// Windows ignores trailing dots and spaces, so ".env." opens .env.
const fileName = path
  ?.split(/[\\/]/)
  .pop()
  .replace(/[. ]+$/, "");

const named = (toolInput.command ?? "").match(/(?<![\w.])\.env(\.[\w-]+)*(?![\w-])/gi) ?? [];

if ((fileName && isEnvName(fileName)) || named.some(isEnvName)) {
  process.stderr.write("Blocked: the agent may not edit .env. Ask the user to change it.");
  process.exit(2);
}
