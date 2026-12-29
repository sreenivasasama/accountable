export type Column<T> = {
  header: string;
  /** What is shown and searched. */
  text: (row: T) => string;
  /** What is sorted, when it is not the text. */
  sort?: (row: T) => number | string;
  cell?: (row: T) => React.ReactNode;
  numeric?: boolean;
};

export function search<T>(rows: T[], columns: Column<T>[], query: string): T[] {
  const wanted = query.trim().toLowerCase();
  if (!wanted) return rows;
  return rows.filter((row) => columns.some((c) => c.text(row).toLowerCase().includes(wanted)));
}

export function compare(a: number | string, b: number | string): number {
  if (typeof a === "number" && typeof b === "number") return a - b;
  return String(a).localeCompare(String(b), "en", { sensitivity: "base", numeric: true });
}
