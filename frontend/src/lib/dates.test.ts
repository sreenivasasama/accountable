import { expect, test } from "vitest";
import { followUpStatus, formatDate, localDate } from "./dates";

test("dates show the year only when it is not this year", () => {
  expect(formatDate("2026-12-29", "2026-12-29")).toBe("29 Dec");
  expect(formatDate("2027-01-01", "2026-12-29")).toBe("1 Jan 27");
});

test("a follow-up is due today on its date and overdue from the day after", () => {
  expect(followUpStatus("2026-06-15", "2026-06-15")).toBe("today");
  expect(followUpStatus("2026-06-14", "2026-06-15")).toBe("overdue");
  expect(followUpStatus("2026-06-16", "2026-06-15")).toBe("upcoming");
});

test("today is the local date, not the UTC one", () => {
  expect(localDate(new Date(2026, 0, 1, 0, 30))).toBe("2026-01-01");
  expect(localDate(new Date(2026, 0, 1, 23, 30))).toBe("2026-01-01");
});
