import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
  type ColumnDef,
  type SortingState,
} from "@tanstack/react-table";
import { useState } from "react";
import { useNavigate } from "react-router";
import { compare, search, type Column } from "../lib/table";
import ui from "./ui.module.css";

type Props<T> = {
  rows: T[] | undefined;
  columns: Column<T>[];
  name: (row: T) => string;
  link: (row: T) => string;
  onEdit: (row: T) => void;
  onDelete: (row: T) => void;
  late?: (row: T) => boolean;
  empty: string;
  filters?: React.ReactNode;
};

export function DataTable<T>({
  rows,
  columns,
  name,
  link,
  onEdit,
  onDelete,
  late,
  empty,
  filters,
}: Props<T>) {
  const [query, setQuery] = useState("");
  const [sorting, setSorting] = useState<SortingState>([]);
  const navigate = useNavigate();
  const table = useReactTable({
    data: search(rows ?? [], columns, query),
    columns: columns.map((column): ColumnDef<T> => ({
      id: column.header,
      header: column.header,
      accessorFn: column.sort ?? column.text,
      sortingFn: (a, b, id) => compare(a.getValue(id), b.getValue(id)),
      sortDescFirst: false,
      cell: ({ row }) => (column.cell ?? column.text)(row.original),
      meta: column,
    })),
    state: { sorting },
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    // There are no pages. Left on, this loops when the rows are a new list on each render.
    autoResetPageIndex: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });
  const numeric = (meta: unknown) => ((meta as Column<T>).numeric ? ui.numeric : undefined);
  const shown = table.getRowModel().rows;

  return (
    <div className={ui.panel}>
      <div className={ui.toolbar}>
        <input
          className={ui.input}
          type="search"
          aria-label="Search"
          placeholder="Search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        {filters}
      </div>
      <table className={ui.table}>
        <thead>
          {table.getHeaderGroups().map((group) => (
            <tr key={group.id}>
              {group.headers.map((header) => {
                const sorted = header.column.getIsSorted();
                return (
                  <th
                    key={header.id}
                    className={numeric(header.column.columnDef.meta)}
                    aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                  >
                    <button onClick={header.column.getToggleSortingHandler()}>
                      {flexRender(header.column.columnDef.header, header.getContext())}
                      {sorted === "asc" ? " ↑" : sorted === "desc" ? " ↓" : ""}
                    </button>
                  </th>
                );
              })}
              <th aria-label="Actions" />
            </tr>
          ))}
        </thead>
        <tbody>
          {shown.map((row) => (
            <tr
              key={row.id}
              className={late?.(row.original) ? ui.late : undefined}
              onClick={() => navigate(link(row.original))}
            >
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className={numeric(cell.column.columnDef.meta)}>
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
              <td onClick={(e) => e.stopPropagation()}>
                <div className={ui.rowActions}>
                  <button
                    className={ui.small}
                    aria-label={`Edit ${name(row.original)}`}
                    onClick={() => onEdit(row.original)}
                  >
                    Edit
                  </button>
                  <button
                    className={ui.small}
                    aria-label={`Delete ${name(row.original)}`}
                    onClick={() => onDelete(row.original)}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows && !shown.length && (
        <p className="muted">{query || rows.length ? "No matches." : empty}</p>
      )}
    </div>
  );
}
