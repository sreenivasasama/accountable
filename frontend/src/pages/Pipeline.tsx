import {
  closestCenter,
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api, useApi } from "../api/client";
import type { Deal } from "../api/types";
import { LateMark } from "../components/Badges";
import { DealForm } from "../components/DealForm";
import ui from "../components/ui.module.css";
import { isLate, moveCard, toColumns, totals, type Columns } from "../lib/board";
import { formatDate } from "../lib/dates";
import { money, shortMoney } from "../lib/format";
import { isClosed, label, STAGE_COLORS, STAGES, type Stage } from "../lib/stages";
import styles from "./Pipeline.module.css";

const isStage = (id: unknown): id is Stage => STAGES.includes(id as Stage);
const columnOf = (columns: Columns, id: unknown) =>
  isStage(id) ? id : STAGES.find((s) => columns[s].includes(id as number));

function CardBody({ deal }: { deal: Deal }) {
  return (
    <>
      <Link to={`/deals/${deal.id}`} draggable={false}>
        {deal.name}
      </Link>
      <small>{deal.organization_name}</small>
      <div className={styles.value}>{money(deal.value_cents)}</div>
      <small>
        <span>{deal.probability}% likely</span>
        <span className="mono">{formatDate(deal.close_date)}</span>
      </small>
      {isLate(deal) && <LateMark />}
    </>
  );
}

const cardClass = (deal: Deal) => `${styles.card} ${isLate(deal) ? styles.late : ""}`;

function Card({ deal }: { deal: Deal }) {
  const navigate = useNavigate();
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: deal.id,
    attributes: { role: "listitem" },
  });
  return (
    <li
      ref={setNodeRef}
      className={`${cardClass(deal)} ${isDragging ? styles.dragging : ""}`}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      aria-label={`${deal.name}, ${deal.organization_name}`}
      onClick={() => navigate(`/deals/${deal.id}`)}
      {...attributes}
      {...listeners}
    >
      <CardBody deal={deal} />
    </li>
  );
}

function Column({ stage, deals, onAdd }: { stage: Stage; deals: Deal[]; onAdd: () => void }) {
  const { setNodeRef } = useDroppable({ id: stage });
  const { fill, ink } = STAGE_COLORS[stage];
  const { value, expected } = totals(deals);
  return (
    <section ref={setNodeRef} className={styles.column} aria-label={label(stage)}>
      <header className={styles.head} style={{ background: fill, color: ink }}>
        <h2>
          {label(stage)} ({deals.length})
        </h2>
        <div>{money(value)}</div>
        <small>{shortMoney(expected)} expected</small>
      </header>
      <SortableContext items={deals.map((d) => d.id)} strategy={verticalListSortingStrategy}>
        <ul className={styles.cards}>
          {deals.map((deal) => (
            <Card key={deal.id} deal={deal} />
          ))}
        </ul>
      </SortableContext>
      <button className={ui.button} onClick={onAdd}>
        Add deal
      </button>
    </section>
  );
}

export function Pipeline() {
  const { data: deals = [] } = useApi<Deal[]>("/deals");
  const client = useQueryClient();
  // While a card is held, the columns follow the pointer. Otherwise they follow the data.
  const [held, setHeld] = useState<{ id: number; columns: Columns } | null>(null);
  const [adding, setAdding] = useState<Stage | null>(null);
  const move = useMutation({
    // One at a time, in the order the cards were dropped.
    scope: { id: "move" },
    mutationFn: ({ id, stage, position }: { id: number; stage: Stage; position: number }) =>
      api(`/deals/${id}/move`, "POST", { stage, position }),
    // Reading the data again also puts a card back if its move was not saved.
    onSettled: () => client.invalidateQueries(),
  });
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );

  const columns = held?.columns ?? toColumns(deals);
  const byId = new Map(deals.map((d) => [d.id, d]));
  const cards = (stage: Stage) => columns[stage].flatMap((id) => byId.get(id) ?? []);
  const open = totals(deals.filter((d) => !isClosed(d.stage)));

  /** The card nearest the pointer in its column, or the column itself below the last card. */
  const collision: CollisionDetection = (args) => {
    const stage = pointerWithin(args).find((c) => isStage(c.id))?.id as Stage | undefined;
    if (!stage || !args.pointerCoordinates) return closestCorners(args);
    const inColumn = args.droppableContainers.filter((c) => columns[stage].includes(c.id as number));
    const last = args.droppableRects.get(columns[stage].at(-1) ?? -1);
    if (!inColumn.length || (last && args.pointerCoordinates.y > last.bottom)) return [{ id: stage }];
    return closestCenter({ ...args, droppableContainers: inColumn });
  };

  const onDragOver = ({ active, over }: DragOverEvent) => {
    if (!held || !over) return;
    const from = columnOf(held.columns, active.id);
    const to = columnOf(held.columns, over.id);
    if (!from || !to || from === to) return;
    const target = held.columns[to];
    let index = target.indexOf(over.id as number);
    const top = active.rect.current.translated?.top ?? 0;
    if (index < 0) index = target.length;
    else if (top > over.rect.top + over.rect.height / 2) index += 1;
    setHeld({
      id: held.id,
      columns: {
        ...held.columns,
        [from]: held.columns[from].filter((id) => id !== held.id),
        [to]: [...target.slice(0, index), held.id, ...target.slice(index)],
      },
    });
  };

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    setHeld(null);
    const id = active.id as number;
    const stage = held && columnOf(held.columns, id);
    if (!held || !over || !stage) return;
    const list = held.columns[stage];
    const overIndex = isStage(over.id) ? list.length - 1 : list.indexOf(over.id as number);
    const ordered = overIndex < 0 ? list : arrayMove(list, list.indexOf(id), overIndex);
    const position = ordered.indexOf(id);
    const before = byId.get(id)!;
    if (before.stage === stage && toColumns(deals)[stage].indexOf(id) === position) return;
    void client.cancelQueries({ queryKey: ["/deals"] });
    client.setQueryData<Deal[]>(["/deals"], moveCard(deals, id, stage, position));
    move.mutate({ id, stage, position });
  };

  const lifted = held && byId.get(held.id);

  return (
    <>
      <div className={ui.header}>
        <h1>Pipeline</h1>
        <div className={styles.totals}>
          <div>
            <span>Open deals, total value</span>
            <strong data-testid="open-value">{money(open.value)}</strong>
          </div>
          <div>
            <span>Expected revenue</span>
            <strong data-testid="open-expected">{money(open.expected)}</strong>
          </div>
        </div>
      </div>
      {move.isError && (
        <p role="alert" className={ui.error}>
          The change was not saved.
        </p>
      )}
      <DndContext
        sensors={sensors}
        collisionDetection={collision}
        onDragStart={({ active }) => setHeld({ id: active.id as number, columns: toColumns(deals) })}
        onDragOver={onDragOver}
        onDragEnd={onDragEnd}
        onDragCancel={() => setHeld(null)}
      >
        <div className={styles.board}>
          {STAGES.map((stage) => (
            <Column key={stage} stage={stage} deals={cards(stage)} onAdd={() => setAdding(stage)} />
          ))}
        </div>
        <DragOverlay>
          {lifted && (
            <div className={`${cardClass(lifted)} ${styles.lifted}`}>
              <CardBody deal={lifted} />
            </div>
          )}
        </DragOverlay>
      </DndContext>
      {adding && <DealForm stage={adding} onClose={() => setAdding(null)} />}
    </>
  );
}
