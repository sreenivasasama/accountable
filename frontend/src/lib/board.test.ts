import { expect, test } from "vitest";
import type { Deal } from "../api/types";
import { isLate, moveCard, toColumns, totals } from "./board";

const deal = (id: number, position: number, more: Partial<Deal> = {}) =>
  ({
    id,
    position,
    stage: "new",
    value_cents: 101,
    probability: 50,
    close_date: "2026-07-01",
    ...more,
  }) as Deal;

test("only open deals past their close date are late", () => {
  expect(isLate({ stage: "new", close_date: "2026-06-14" }, "2026-06-15")).toBe(true);
  expect(isLate({ stage: "new", close_date: "2026-06-15" }, "2026-06-15")).toBe(false);
  expect(isLate({ stage: "won", close_date: "2026-06-14" }, "2026-06-15")).toBe(false);
});

test("expected revenue is rounded once", () => {
  expect(totals([deal(1, 0), deal(2, 1)])).toEqual({ value: 202, expected: 101 });
});

test("moving a card within a column", () => {
  const moved = moveCard([deal(1, 0), deal(2, 1), deal(3, 2)], 1, "new", 2);
  expect(toColumns(moved).new).toEqual([2, 3, 1]);
});

test("moving a card to Won takes its probability and today's date", () => {
  const moved = moveCard([deal(1, 0), deal(2, 0, { stage: "won" })], 1, "won", 1, "2026-06-15");
  expect(toColumns(moved).won).toEqual([2, 1]);
  expect(moved[0]).toMatchObject({ probability: 100, close_date: "2026-06-15" });
});
