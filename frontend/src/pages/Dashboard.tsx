import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  DefaultTooltipContent,
  Funnel,
  FunnelChart,
  LabelList,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";
import { Link } from "react-router";
import { useApi } from "../api/client";
import type { Dashboard as Figures, Entry } from "../api/types";
import { DueMark } from "../components/Badges";
import { useMarkDone } from "../components/Timeline";
import ui from "../components/ui.module.css";
import { formatDate, formatTime, monthName } from "../lib/dates";
import { money, shortMoney } from "../lib/format";
import { label, STAGE_COLORS, type Stage } from "../lib/stages";
import styles from "./Dashboard.module.css";

const axis = { fontSize: 11, fontFamily: "var(--mono)", fill: "var(--muted)" };
const hoverBox = { background: "var(--field)", borderColor: "var(--chart-hover-line)" };

function Panel({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={ui.panel} aria-label={title}>
      <div className={ui.panelHead}>
        <h2>{title}</h2>
        {note && <span className="muted">{note}</span>}
      </div>
      {children}
    </section>
  );
}

function Subject({ entry }: { entry: Entry }) {
  const to = entry.deal_id ? `/deals/${entry.deal_id}` : `/contacts/${entry.contact_id}`;
  return (
    <small>
      <Link className="muted" to={to}>
        {entry.subject}
      </Link>
    </small>
  );
}

export function Dashboard() {
  const { data } = useApi<Figures>("/dashboard");
  const done = useMarkDone();
  if (!data) return <h1>Dashboard</h1>;

  const thisMonth = new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric" });
  const tiles = [
    [
      "Open pipeline",
      money(data.open_value_cents),
      `${data.open_count} open deals`,
      "var(--sea-green)",
      "var(--midnight)",
    ],
    [
      "Expected revenue",
      money(data.expected_cents),
      "Value times probability",
      "var(--marigold)",
      "var(--midnight)",
    ],
    [
      "Revenue won this month",
      money(data.won_this_month.revenue_cents),
      thisMonth,
      "var(--coral)",
      "var(--midnight)",
    ],
    [
      "Deals won this month",
      String(data.won_this_month.count),
      thisMonth,
      "var(--cerulean-dark)",
      "var(--white)",
    ],
  ];
  const months = data.by_month.map((m, i) => ({
    ...m,
    name: monthName(m.month),
    fill: i === data.by_month.length - 1 ? "var(--chart-mark)" : "var(--chart-bar)",
    // The hover box writes in the bar's color, in a shade that can be read on it.
    ink: i === data.by_month.length - 1 ? "var(--chart-mark)" : "var(--chart-bar-text)",
  }));
  const funnel = data.funnel.map((f) => ({
    ...f,
    name: label(f.stage),
    fill: STAGE_COLORS[f.stage].fill,
    amount: money(f.value_cents),
  }));

  return (
    <div className={styles.grid}>
      <div className={ui.header} style={{ marginBottom: 0 }}>
        <h1>Dashboard</h1>
        <span className="muted">
          {new Date().toLocaleDateString("en-GB", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </span>
      </div>
      <div className={styles.tiles}>
        {tiles.map(([title, figure, note, background, color]) => (
          <section
            key={title}
            className={styles.tile}
            style={{ background, color }}
            aria-label={title}
          >
            <h2>{title}</h2>
            <strong>{figure}</strong>
            <span>{note}</span>
          </section>
        ))}
      </div>
      <div className={styles.two}>
        <Panel title="Revenue won by month" note="Last 12 months">
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={months} margin={{ top: 8, right: 16 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} interval={0} />
              <YAxis
                tick={axis}
                tickLine={false}
                axisLine={false}
                width={70}
                tickFormatter={shortMoney}
              />
              <Tooltip
                formatter={(value) => [money(Number(value)), "Revenue"]}
                contentStyle={hoverBox}
                cursor={{ stroke: "var(--chart-cursor)" }}
              />
              <Area
                dataKey="revenue_cents"
                stroke="var(--chart-mark)"
                strokeWidth={2.5}
                fill="var(--chart-area)"
                fillOpacity="var(--chart-area-opacity)"
                dot={{ r: 3, fill: "var(--chart-mark)" }}
                activeDot={{ stroke: "var(--panel)" }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Deals won by month" note="Last 12 months">
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={months} margin={{ top: 8, right: 16 }}>
              <CartesianGrid vertical={false} stroke="var(--line)" />
              <XAxis dataKey="name" tick={axis} tickLine={false} axisLine={false} interval={0} />
              <YAxis
                tick={axis}
                tickLine={false}
                axisLine={false}
                width={30}
                allowDecimals={false}
              />
              <Tooltip
                formatter={(value) => [value, "Deals won"]}
                contentStyle={hoverBox}
                cursor={{ fill: "var(--page)", stroke: "var(--chart-cursor)" }}
                content={BarHover}
              />
              <Bar dataKey="count" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>
      <div className={styles.two}>
        <Panel title="Sales funnel" note="Value that reached each stage">
          <ResponsiveContainer width="100%" height={380}>
            <FunnelChart margin={{ right: 100 }}>
              <Funnel
                dataKey="value_cents"
                data={funnel}
                lastShapeType="rectangle"
                isAnimationActive={false}
                stroke="var(--panel)"
              >
                <LabelList position="center" dataKey="name" content={FunnelName} />
                <LabelList
                  position="right"
                  dataKey="amount"
                  fill="var(--text)"
                  stroke="none"
                  fontFamily="var(--mono)"
                />
              </Funnel>
            </FunnelChart>
          </ResponsiveContainer>
        </Panel>
        <Panel title="Follow-ups" note={`${data.follow_ups.length} not done`}>
          {!data.follow_ups.length && <p className="muted">Nothing to follow up.</p>}
          <ul className={`${ui.list} ${styles.followUps}`}>
            {data.follow_ups.map((entry) => (
              <li key={entry.id} className={ui.row}>
                <span className="mono" style={{ width: 80, whiteSpace: "nowrap" }}>
                  {formatDate(entry.follow_up_date!)}
                </span>
                <div className={ui.grow}>
                  <div>{entry.description}</div>
                  <Subject entry={entry} />
                </div>
                <DueMark date={entry.follow_up_date!} />
                <button
                  className={ui.small}
                  aria-label={`Done: ${entry.description}`}
                  onClick={() => done.mutate(entry.id)}
                >
                  Done
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <Panel title="Recent activity">
        <ul className={styles.recent}>
          {data.recent.map((entry) => (
            <li key={`${entry.kind}-${entry.id}`}>
              <span className="mono muted">{formatTime(entry.at)}</span>
              <strong>{label(entry.type)}</strong>
              <div>
                <div>{entry.description}</div>
                <Subject entry={entry} />
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

function BarHover(props: TooltipContentProps) {
  const payload = props.payload.map((item) => ({ ...item, color: item.payload.ink }));
  return <DefaultTooltipContent {...props} payload={payload} />;
}

/** Stage names inside the funnel, in the text color that suits each stage. */
function FunnelName(props: {
  x?: unknown;
  y?: unknown;
  width?: unknown;
  height?: unknown;
  value?: unknown;
}) {
  const { x, y, width, height, value } = props;
  const stage = String(value).toLowerCase() as Stage;
  return (
    <text
      x={Number(x) + Number(width) / 2}
      y={Number(y) + Number(height) / 2}
      textAnchor="middle"
      dominantBaseline="central"
      fontWeight={600}
      fontSize={13}
      fill={STAGE_COLORS[stage].ink}
    >
      {String(value)}
    </text>
  );
}
