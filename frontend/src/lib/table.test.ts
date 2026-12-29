import { expect, test } from "vitest";
import { compare, search, type Column } from "./table";

const columns: Column<{ name: string; city: string }>[] = [
  { header: "Name", text: (r) => r.name },
  { header: "City", text: (r) => r.city },
];
const rows = [
  { name: "Acme", city: "Leeds" },
  { name: "Bolt", city: "York" },
];

test("search ignores case and looks in every column", () => {
  expect(search(rows, columns, "LEE")).toEqual([rows[0]]);
  expect(search(rows, columns, "bo")).toEqual([rows[1]]);
  expect(search(rows, columns, " ")).toEqual(rows);
  expect(search(rows, columns, "zzz")).toEqual([]);
});

test("numbers sort by value and text ignores case", () => {
  expect([10, 9, 100].sort(compare)).toEqual([9, 10, 100]);
  expect(["b", "A", "c"].sort(compare)).toEqual(["A", "b", "c"]);
});
