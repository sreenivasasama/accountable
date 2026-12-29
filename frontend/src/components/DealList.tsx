import { Link } from "react-router";
import type { Deal } from "../api/types";
import { isLate } from "../lib/board";
import { money } from "../lib/format";
import { LateMark, StageLabel } from "./Badges";
import ui from "./ui.module.css";

export function DealList({ deals }: { deals: Deal[] }) {
  return (
    <section className={ui.panel} aria-label="Deals">
      <div className={ui.panelHead}>
        <h2>Deals</h2>
      </div>
      {!deals.length && <p className="muted">No deals.</p>}
      <ul className={ui.list}>
        {deals.map((deal) => (
          <li key={deal.id} className={ui.row}>
            <Link className={ui.grow} to={`/deals/${deal.id}`}>
              {deal.name}
            </Link>
            {isLate(deal) && <LateMark />}
            <StageLabel stage={deal.stage} />
            <span className="mono">{money(deal.value_cents)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
