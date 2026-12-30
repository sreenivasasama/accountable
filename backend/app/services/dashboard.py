from datetime import date

from sqlalchemy import Connection, select

from app import clock
from app.schema import CLOSED, STAGES, activities, deals
from app.services.activities import timeline


def last_months(today: date, count: int = 12) -> list[str]:
    """The last `count` calendar months, oldest first, including this one."""
    index = today.year * 12 + today.month - 1
    return [f"{i // 12}-{i % 12 + 1:02d}" for i in range(index - count + 1, index + 1)]


def figures(conn: Connection) -> dict:
    today = clock.today()
    rows = conn.execute(select(deals)).mappings().all()
    open_deals = [d for d in rows if d["stage"] not in CLOSED]
    months: dict[str, dict] = {
        m: {"month": m, "count": 0, "revenue_cents": 0} for m in last_months(today)
    }
    for deal in rows:
        month = months.get(f"{deal['close_date']:%Y-%m}")
        if deal["stage"] == "won" and month:
            month["count"] += 1
            month["revenue_cents"] += deal["value_cents"]

    funnel_stages = STAGES[: STAGES.index("won") + 1]
    reached = [
        (
            funnel_stages.index(d["lost_from_stage"] if d["stage"] == "lost" else d["stage"]),
            d["value_cents"],
        )
        for d in rows
    ]
    weighted = sum(d["value_cents"] * d["probability"] for d in open_deals)
    follow_ups = timeline(
        conn, [activities.c.follow_up_date.is_not(None), activities.c.done.is_(False)], stages=False
    )
    follow_ups.sort(key=lambda e: (e["follow_up_date"], e["id"]))
    return {
        "open_count": len(open_deals),
        "open_value_cents": sum(d["value_cents"] for d in open_deals),
        "expected_cents": (weighted + 50) // 100,
        "won_this_month": months[f"{today:%Y-%m}"],
        "by_month": list(months.values()),
        "funnel": [
            {"stage": stage, "value_cents": sum(value for top, value in reached if top >= i)}
            for i, stage in enumerate(funnel_stages)
        ],
        "follow_ups": follow_ups,
        "recent": timeline(conn)[:10],
    }
