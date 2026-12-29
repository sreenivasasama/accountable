"""Sample data, dated relative to the day it is loaded. Run with `npm run seed`."""

import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, insert

from app import clock, db, schema

ORGANIZATIONS = [
    ("Alder & Co", "Accounting"),
    ("Bluepeak Energy", "Energy"),
    ("Fernway Foods", "Food and drink"),
    ("Harbourside Dental", "Healthcare"),
    ("Kestrel Logistics", "Logistics"),
    ("Larkspur Schools", "Education"),
    ("Meridian Clinics", "Healthcare"),
    ("Northgate Studios", "Media"),
    ("Quarry Lane Builders", "Construction"),
    ("Solstice Hotels", "Hospitality"),
    ("Tidewater Marine", "Logistics"),
    ("Vantage Retail Group", "Retail"),
]
FIRST = ["Amara", "Ben", "Chloe", "Dev", "Elena", "Farid", "Grace", "Hugo", "Isha", "Jonas", "Keiko", "Liam",
         "Maya", "Nikhil", "Orla", "Pedro", "Quinn", "Rosa", "Sam", "Tariq", "Uma", "Victor", "Wren", "Yusuf"]
LAST = ["Abbott", "Banerjee", "Costa", "Dunne", "Eze", "Fischer", "Gupta", "Hale", "Ito", "Jensen", "Khan",
        "Lopez", "Moreau", "Novak", "Okafor", "Park", "Reyes", "Shah", "Turner", "Walsh"]
TITLES = ["Managing director", "Operations manager", "Finance lead", "Office manager", "Head of IT", "Buyer"]
DEAL_NAMES = ["Website rebuild", "Staff portal", "Annual support", "Security review", "Rollout phase 2",
              "Booking system", "Stock reporting", "Fleet tracking", "Data clean-up"]
ACTIVITY_TEXT = {
    "call": ["Talked through the delivery dates", "Asked for a second reference", "Agreed scope for the pilot",
             "Checked who signs off the budget"],
    "email": ["Sent the proposal and price list", "Followed up after the first meeting", "Shared the case study"],
    "note": ["Finance wants the cost split over two years", "New operations lead joins next month",
             "Prefers calls in the morning"],
}
FOLLOW_UPS = ["Send revised quote", "Call back about budget", "Confirm demo time", "Email contract draft",
              "Share case study", "Book site visit", "Check in after the break", "Renewal conversation"]
OPEN_STAGES = ["new", "qualified", "proposal", "negotiation"]


def load_sample_data(conn: Connection) -> None:
    rng = random.Random(42)
    today = clock.today()
    now = clock.now()

    def moment(day: date, hour: int = 10) -> datetime:
        """A time on that day, never later than now."""
        return min(clock.to_utc(datetime.combine(day, time(hour, rng.randrange(60))).astimezone()), now)

    for i, (name, industry) in enumerate(ORGANIZATIONS, 1):
        domain = "".join(c for c in name.lower() if c.isalnum())
        conn.execute(insert(schema.organizations).values(
            id=i, name=name, industry=industry, website=f"www.{domain}.example", notes="",
            created_at=moment(today - timedelta(days=500))))

    # 35 contacts, at least two at each organization.
    people = rng.sample([f"{f} {l}" for f in FIRST for l in LAST], 35)
    by_organization: dict[int, list[int]] = {}
    for i, person in enumerate(people, 1):
        organization = (i - 1) % len(ORGANIZATIONS) + 1
        by_organization.setdefault(organization, []).append(i)
        conn.execute(insert(schema.contacts).values(
            id=i, organization_id=organization, name=person,
            email=f"{person.split()[0].lower()}.{person.split()[1].lower()}@example.com",
            phone=f"555 01{i:02d}", job_title=rng.choice(TITLES), status=schema.STATUSES[i % 3],
            created_at=moment(today - timedelta(days=450))))

    # Each entry: (stage, close date, stage it was lost from).
    plan: list[tuple[str, date, str | None]] = []
    month_start = today.replace(day=1)
    for months_ago in range(12):
        start = month_start
        for _ in range(months_ago):
            start = (start - timedelta(days=1)).replace(day=1)
        days = today.day if months_ago == 0 else 27
        for _ in range(3 if months_ago == 0 else rng.choice([1, 2, 2, 3, 4])):
            plan.append(("won", start + timedelta(days=rng.randrange(days)), None))
    for lost_from in ["new", "qualified", "proposal", "negotiation", "proposal"]:
        plan.append(("lost", today - timedelta(days=rng.randrange(10, 300)), lost_from))
    for stage, count in zip(OPEN_STAGES, [6, 5, 5, 4]):
        plan += [(stage, today + timedelta(days=rng.randrange(5, 180)), None) for _ in range(count)]
    # Four open deals are running late, one at each open stage.
    for stage in OPEN_STAGES:
        index = next(i for i, p in enumerate(plan) if p[0] == stage)
        plan[index] = (stage, today - timedelta(days=rng.randrange(3, 25)), None)

    positions = dict.fromkeys(schema.STAGES, 0)
    for i, (stage, close_date, lost_from) in enumerate(plan, 1):
        organization = rng.randrange(1, len(ORGANIZATIONS) + 1)
        closed = stage in schema.CLOSED
        last_change = close_date if closed else today - timedelta(days=rng.randrange(1, 20))
        reached = lost_from or stage
        path = schema.STAGES[: schema.STAGES.index(reached) + 1]
        if stage == "won":
            path = schema.STAGES[: schema.STAGES.index("won") + 1]
        elif stage == "lost":
            path = [*path, "lost"]
        created = last_change - timedelta(days=12 * len(path))
        conn.execute(insert(schema.deals).values(
            id=i, organization_id=organization, contact_id=rng.choice(by_organization[organization]),
            name=rng.choice(DEAL_NAMES), stage=stage, value_cents=rng.randrange(8, 91) * 50_000,
            probability=schema.PROBABILITY[stage], close_date=close_date, position=positions[stage],
            lost_from_stage=lost_from, created_at=moment(created)))
        positions[stage] += 1
        for step, (before, after) in enumerate(zip(path, path[1:]), 1):
            day = last_change - timedelta(days=12 * (len(path) - 1 - step))
            conn.execute(insert(schema.stage_changes).values(
                deal_id=i, from_stage=before, to_stage=after, changed_at=moment(day)))

    def activity(n: int, description: str, kind: str, days_ago: int, follow_up: date | None, done: bool) -> None:
        # Three in four belong to a deal, the rest to a contact.
        owner = {"deal_id": rng.randrange(1, len(plan) + 1)} if n % 4 else {"contact_id": rng.randrange(1, 36)}
        conn.execute(insert(schema.activities).values(
            type=kind, description=description, happened_at=moment(today - timedelta(days=days_ago), 9),
            follow_up_date=follow_up, done=done, **owner))

    for n in range(64):
        kind = rng.choice(schema.ACTIVITY_TYPES)
        activity(n, rng.choice(ACTIVITY_TEXT[kind]), kind, rng.randrange(0, 120), None, False)
    # Days from today: overdue, due today and upcoming.
    for n, offset in enumerate([-9, -6, -2, 0, 0, 3, 8, 15, 27]):
        activity(n, FOLLOW_UPS[n % len(FOLLOW_UPS)], rng.choice(["call", "email"]), 12 - n,
                 today + timedelta(days=offset), False)
    for n in range(7):
        activity(n, FOLLOW_UPS[n], "call", 40 + n, today - timedelta(days=30 + n), True)


if __name__ == "__main__":
    db.reset()
    print("The sample data is loaded.")
