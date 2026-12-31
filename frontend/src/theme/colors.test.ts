/// <reference types="node" />
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// Read from disk, as Vitest blanks CSS that is imported.
const src = join(import.meta.dirname, "..");
const read = (file: string) => readFileSync(join(src, file), "utf8");
const css = read("theme/global.css");

/** The custom properties declared in the block that starts with `selector {`. */
function tokens(selector: string) {
  const block = css.slice(css.indexOf(`${selector} {`)).split("}")[0];
  return Object.fromEntries(
    [...block.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
}

const light = tokens(":root");
const dark = tokens(':root[data-theme="dark"]');
const modes = { light, dark: { ...light, ...dark } };

/** Tokens that are meant to be the same in both modes. */
const shared = [
  ...["--sea-green", "--marigold", "--coral", "--cerulean", "--raspberry", "--midnight"],
  ...["--sea-mist", "--white", "--black", "--green-dark", "--marigold-dark", "--coral-dark"],
  ...["--cerulean-dark", "--raspberry-dark", "--radius", "--sans", "--serif", "--mono"],
  ...["--sidebar-hover", "--overlay", "--shadow", "--switch-off", "--chart-bar"],
  ...["new", "qualified", "proposal", "negotiation"].flatMap((s) => [
    `--stage-${s}`,
    `--stage-${s}-text`,
  ]),
  "--stage-lost",
  "--stage-lost-text",
];

test("every token has a dark value or is deliberately shared by both modes", () => {
  expect(Object.keys(dark).length).toBeGreaterThan(0);
  expect(Object.keys(light).filter((name) => !(name in dark))).toEqual(
    expect.arrayContaining(shared),
  );
  expect(Object.keys(light).filter((name) => !(name in dark) && !shared.includes(name))).toEqual(
    [],
  );
  expect(Object.keys(dark).filter((name) => !(name in light) || shared.includes(name))).toEqual([]);
});

function luminance(mode: Record<string, string>, name: string): number {
  const value = mode[name];
  const other = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
  if (other) return luminance(mode, other);
  expect(value, name).toMatch(/^#[0-9a-f]{6}$/);
  const [r, g, b] = [1, 3, 5].map((at) => {
    const c = parseInt(value.slice(at, at + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function ratio(mode: Record<string, string>, text: string, background: string) {
  const [low, high] = [luminance(mode, text), luminance(mode, background)].sort((a, b) => a - b);
  return (high + 0.05) / (low + 0.05);
}

/** Each text color with the backgrounds it is written on. */
const pairs: [string, string[]][] = [
  ["--text", ["--page", "--panel", "--soft", "--field", "--field-disabled", "--late"]],
  ["--muted", ["--page", "--panel"]],
  ["--late-muted", ["--late"]],
  ["--link", ["--page", "--panel"]],
  ["--error", ["--page", "--panel"]],
  ["--selected-text", ["--selected"]],
  ["--due-text", ["--due"]],
  ["--chart-mark", ["--field"]],
  ["--chart-bar-text", ["--field"]],
  ["--midnight", ["--sea-green", "--marigold", "--coral"]],
  ["--white", ["--midnight", "--cerulean-dark", "--raspberry-dark"]],
  ["--sea-mist", ["--midnight"]],
  ...["new", "qualified", "proposal", "negotiation", "won", "lost"].map((s): [string, string[]] => [
    `--stage-${s}-text`,
    [`--stage-${s}`],
  ]),
];

/** The spec's exception: large bold labels, such as the delete button, need 3:1. */
const boldLabels: [string, string[]][] = [["--white", ["--raspberry"]]];

/** Light mode's bar hover text is Cerulean, as it was before dark mode, so only dark is checked. */
const darkOnly = ["--chart-bar-text on --field"];

test.each(Object.entries(modes))("text can be read in %s mode", (name, mode) => {
  const tooFaint = [
    ...pairs.map((pair) => [...pair, 4.5] as const),
    ...boldLabels.map((pair) => [...pair, 3] as const),
  ].flatMap(([text, backgrounds, least]) =>
    backgrounds
      .filter((on) => !(name === "light" && darkOnly.includes(`${text} on ${on}`)))
      .filter((on) => ratio(mode, text, on) < least)
      .map((on) => `${text} on ${on}: ${ratio(mode, text, on).toFixed(2)}`),
  );
  expect(tooFaint).toEqual([]);
});

const sources = ["components", "pages"]
  .flatMap((folder) => readdirSync(join(src, folder)).map((name) => `${folder}/${name}`))
  .filter((file) => !file.includes(".test."))
  .concat("lib/stages.ts");
const literal = /#[0-9a-f]{3,8}\b|\b(rgba?|hsla?|oklch|oklab)\(|(?<![\w-])(white|black)(?![\w-])/gi;

test("components, pages, stages and CSS modules hold no colors of their own", () => {
  expect(sources.length).toBeGreaterThan(20);
  const found = sources.flatMap((file) =>
    [...read(file).matchAll(literal)].map(([color]) => `${file}: ${color}`),
  );
  expect(found).toEqual([]);
});
