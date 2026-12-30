// Stop hook: runs `npm run check:quick` when the agent finishes a turn. Exit code 2 sends the
// failure back to the agent. It blocks once: the next stop has stop_hook_active set.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const input = JSON.parse(readFileSync(0, "utf8"));
if (input.stop_hook_active) process.exit(0);

const run = spawnSync("npm run check:quick", {
  cwd: process.env.CLAUDE_PROJECT_DIR,
  shell: true,
  encoding: "utf8",
  maxBuffer: 50 * 1024 * 1024,
});
if (run.status === 0) process.exit(0);

// Keep both ends: lint errors come first in the output, test failures last.
const output = `${run.stdout}${run.stderr}${run.error ?? ""}`;
const half = 4000;
const shown =
  output.length <= 2 * half ? output : `${output.slice(0, half)}\n[...]\n${output.slice(-half)}`;
process.stderr.write(`npm run check:quick failed. Fix this before finishing:\n\n${shown}`);
process.exit(2);
