import type { Deal } from "../api/types";
import { localDate } from "./dates";
import { isClosed, PROBABILITY, STAGES, type Stage } from "./stages";

export function isLate(deal: Pick<Deal, "stage" | "close_date">, today = localDate()): boolean {
  return !isClosed(deal.stage) && deal.close_date < today;
}

export function totals(deals: Pick<Deal, "value_cents" | "probability">[]) {
  const value = deals.reduce((sum, d) => sum + d.value_cents, 0);
  const weighted = deals.reduce((sum, d) => sum + d.value_cents * d.probability, 0);
  return { value, expected: Math.round(weighted / 100) };
}

export type Columns = Record<Stage, number[]>;

/** The card ids in each stage, top first. */
export function toColumns(deals: Deal[]): Columns {
  const columns = Object.fromEntries(STAGES.map((s) => [s, [] as number[]])) as Columns;
  for (const deal of [...deals].sort((a, b) => a.position - b.position || a.id - b.id))
    columns[deal.stage].push(deal.id);
  return columns;
}

/** What the board shows as soon as a card is dropped, before the server answers. */
export function moveCard(
  deals: Deal[],
  id: number,
  stage: Stage,
  position: number,
  today = localDate(),
): Deal[] {
  const columns = toColumns(deals);
  for (const s of STAGES) columns[s] = columns[s].filter((other) => other !== id);
  columns[stage].splice(position, 0, id);
  return deals.map((deal) => {
    if (deal.id !== id) return { ...deal, position: columns[deal.stage].indexOf(deal.id) };
    const changed =
      deal.stage === stage
        ? deal
        : {
            ...deal,
            stage,
            probability: PROBABILITY[stage],
            close_date: isClosed(stage) ? today : deal.close_date,
          };
    return { ...changed, position: columns[stage].indexOf(id) };
  });
}
