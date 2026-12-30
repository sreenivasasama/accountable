import type { DndContextProps } from "@dnd-kit/core";
import { act, cleanup, screen, within } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { contact, deal, dialog, fakeApi, organization, show } from "../testing/api";
import { Pipeline } from "./Pipeline";

// A real drag needs a laid-out page, which the end-to-end tests have. Here the board's
// handlers are called with what the drag library would pass them.
const board = vi.hoisted(() => ({ props: {} as DndContextProps }));
vi.mock("@dnd-kit/core", async (original) => {
  const actual = await original<typeof import("@dnd-kit/core")>();
  return {
    ...actual,
    DndContext: (props: DndContextProps) => {
      board.props = props;
      return <actual.DndContext {...props} />;
    },
    pointerWithin: ({ pointerCoordinates }: { pointerCoordinates: { x: number } | null }) =>
      pointerCoordinates?.x ? [{ id: "qualified" }] : [],
    closestCenter: () => [{ id: "nearest-card" }],
    closestCorners: () => [{ id: "nearest-corner" }],
  };
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const deals = [
  deal(),
  deal({ id: 2, name: "Audit", stage: "qualified", close_date: "2000-01-01" }),
  deal({ id: 3, name: "Fleet", stage: "qualified", position: 1 }),
];
const names = (stage: string) =>
  within(screen.getByRole("region", { name: stage }))
    .queryAllByRole("link")
    .map((link) => link.textContent);
const active = (top = 0) => ({ id: 1, rect: { current: { translated: { top } } } });
const over = (id: number | string) => ({ id, rect: { top: 100, height: 40 } });
// Only the fields the board reads are faked.
const event = (e: object) => e as never;
const start = () => act(() => board.props.onDragStart!(event({ active: active() })));
const moveOver = (target: ReturnType<typeof over> | null, top = 0) =>
  act(() => board.props.onDragOver!(event({ active: active(top), over: target })));
const drop = (target: ReturnType<typeof over> | null) =>
  act(() => board.props.onDragEnd!(event({ active: active(), over: target })));

async function open() {
  const changes = fakeApi({
    "GET /deals": deals,
    "GET /organizations": [organization()],
    "GET /contacts": [contact()],
  });
  const { user } = show(<Pipeline />);
  await screen.findByText("Portal");
  return { changes, user };
}

test("shows each column with its totals, and adds a deal at a column's stage", async () => {
  const { user } = await open();
  expect(screen.getByRole("heading", { name: "Qualified (2)" })).toBeTruthy();
  expect(screen.getByTestId("open-value").textContent).toBe("US$3,000");
  expect(screen.getByText("Late")).toBeTruthy();
  const lost = within(screen.getByRole("region", { name: "Lost" }));
  await user.click(lost.getByRole("button", { name: "Add deal" }));
  expect(((await dialog().findByLabelText("Stage")) as HTMLSelectElement).value).toBe("lost");
});

test("a held card follows the pointer into a column and is saved where dropped", async () => {
  const { changes } = await open();
  start();
  moveOver(null);
  moveOver(over("new"));
  moveOver(over(3), 200);
  expect(names("Qualified")).toEqual(["Audit", "Fleet", "Portal"]);
  drop(over(2));
  await vi.waitFor(() =>
    expect(changes).toEqual([
      { method: "POST", path: "/deals/1/move", body: { stage: "qualified", position: 0 } },
    ]),
  );
});

test("a card can be held over a column or above a card", async () => {
  await open();
  start();
  moveOver(over("qualified"));
  expect(names("Qualified")).toEqual(["Audit", "Fleet", "Portal"]);
  moveOver(over(3));
  drop(over("qualified"));
  await vi.waitFor(() => expect(names("New")).toEqual(["Portal"]));
});

test("a card put back, or cancelled, is not saved", async () => {
  const { changes } = await open();
  start();
  drop(over(1));
  start();
  drop(null);
  start();
  act(() => board.props.onDragCancel!(event({})));
  expect(changes).toEqual([]);
});

test("the pointer picks the nearest card, or the column below the last one", async () => {
  await open();
  const find = (x: number, y: number) =>
    board.props.collisionDetection!(
      event({
        pointerCoordinates: { x, y },
        droppableContainers: [{ id: 2 }, { id: 3 }],
        droppableRects: new Map([[3, { bottom: 100 }]]),
      }),
    );
  expect(find(0, 0)).toEqual([{ id: "nearest-corner" }]);
  expect(find(1, 50)).toEqual([{ id: "nearest-card" }]);
  expect(find(1, 150)).toEqual([{ id: "qualified" }]);
});

test("a move that fails says so", async () => {
  fakeApi({
    "GET /deals": deals,
    "POST /deals/1/move": Response.json({}, { status: 500 }),
  });
  show(<Pipeline />);
  await screen.findByText("Portal");
  start();
  moveOver(over("won"));
  drop(over("won"));
  expect((await screen.findByRole("alert")).textContent).toBe("The change was not saved.");
});
