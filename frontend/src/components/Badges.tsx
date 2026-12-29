import { label, STAGE_COLORS, type Stage } from "../lib/stages";
import { followUpStatus } from "../lib/dates";
import ui from "./ui.module.css";

export function StageLabel({ stage }: { stage: Stage }) {
  const { fill, ink } = STAGE_COLORS[stage];
  return (
    <span className={ui.stage} style={{ background: fill, color: ink }}>
      {label(stage)}
    </span>
  );
}

export function LateMark() {
  return <span className={ui.overdue}>Late</span>;
}

export function DueMark({ date }: { date: string }) {
  const status = followUpStatus(date);
  if (status === "upcoming") return null;
  return <span className={ui[status]}>{status === "overdue" ? "Overdue" : "Due today"}</span>;
}
