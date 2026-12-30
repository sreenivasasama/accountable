"""Activities, stage entries and the timelines that combine them."""

from datetime import UTC, datetime

from sqlalchemy import Connection, delete, insert, or_, select, update

from app import clock
from app.errors import AppError, invalid
from app.models import Activity
from app.schema import activities, contacts, deals, organizations, stage_changes
from app.services.common import get_row, merged


def stamp(value: datetime) -> str:
    return value.replace(tzinfo=UTC).isoformat()


def timeline(
    conn: Connection, activity_where=(), stage_where=(), stages: bool = True
) -> list[dict]:
    """Activities and stage entries as one list, newest first."""
    deal_names = {
        row.id: f"{row.organization}: {row.name}"
        for row in conn.execute(
            select(deals.c.id, deals.c.name, organizations.c.name.label("organization")).join(
                organizations
            )
        )
    }
    contact_names = dict(conn.execute(select(contacts.c.id, contacts.c.name)).all())
    entries: list[dict] = []
    for row in conn.execute(select(activities).where(*activity_where)).mappings():
        entries.append(
            {
                **row,
                "kind": "activity",
                "at": row["happened_at"],
                "subject": deal_names[row["deal_id"]]
                if row["deal_id"]
                else contact_names[row["contact_id"]],
            }
        )
    if stages:
        for row in conn.execute(select(stage_changes).where(*stage_where)).mappings():
            entries.append(
                {
                    "kind": "stage",
                    "id": row["id"],
                    "type": "stage",
                    "description": f"Moved from {row['from_stage'].title()} to {row['to_stage'].title()}",
                    "deal_id": row["deal_id"],
                    "contact_id": None,
                    "at": row["changed_at"],
                    "follow_up_date": None,
                    "done": False,
                    "subject": deal_names[row["deal_id"]],
                }
            )
    entries.sort(key=lambda e: (e["at"], e["id"]), reverse=True)
    for entry in entries:
        entry.pop("happened_at", None)
        entry["at"] = stamp(entry["at"])
    return entries


def deal_timeline(conn: Connection, deal_id: int) -> list[dict]:
    get_row(conn, deals, deal_id, "deal")
    return timeline(conn, [activities.c.deal_id == deal_id], [stage_changes.c.deal_id == deal_id])


def contact_timeline(conn: Connection, contact_id: int) -> list[dict]:
    get_row(conn, contacts, contact_id, "contact")
    theirs = select(deals.c.id).where(deals.c.contact_id == contact_id)
    return timeline(
        conn,
        [or_(activities.c.contact_id == contact_id, activities.c.deal_id.in_(theirs))],
        [stage_changes.c.deal_id.in_(theirs)],
    )


def create(conn: Connection, data: Activity) -> dict:
    if (data.contact_id is None) == (data.deal_id is None):
        raise invalid("contact_id", "An activity belongs to one contact or one deal.")
    if data.contact_id is not None:
        get_row(conn, contacts, data.contact_id, "contact")
    if data.deal_id is not None:
        get_row(conn, deals, data.deal_id, "deal")
    values = data.model_dump()
    values["happened_at"] = clock.to_utc(data.happened_at) if data.happened_at else clock.now()
    values["done"] = data.done and data.follow_up_date is not None
    id = conn.execute(insert(activities).values(values).returning(activities.c.id)).scalar_one()
    return {"id": id}


def edit(conn: Connection, id: int, changes: dict) -> dict:
    current = get_row(conn, activities, id, "activity")
    current["happened_at"] = current["happened_at"].replace(tzinfo=UTC)
    # What an activity belongs to is fixed once it is logged.
    changes = {k: v for k, v in changes.items() if k not in ("contact_id", "deal_id")}
    data = merged(Activity, current, changes)
    if data.happened_at is None:
        raise AppError(422, "Say when it happened.", {"happened_at": "Say when it happened."})
    values = data.model_dump(exclude={"contact_id", "deal_id"})
    values["happened_at"] = clock.to_utc(data.happened_at)
    values["done"] = data.done and data.follow_up_date is not None
    conn.execute(update(activities).where(activities.c.id == id).values(values))
    return {"id": id}


def remove(conn: Connection, id: int) -> None:
    get_row(conn, activities, id, "activity")
    conn.execute(delete(activities).where(activities.c.id == id))
