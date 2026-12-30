"""Stage, probability, close date and card order rules."""

from sqlalchemy import Connection, delete, func, insert, select, update

from app import clock
from app.errors import invalid
from app.models import Deal, Move
from app.schema import (
    CLOSED,
    PROBABILITY,
    activities,
    contacts,
    deals,
    organizations,
    stage_changes,
)
from app.services.common import get_row, merged


def listing(conn: Connection, *where) -> list[dict]:
    query = (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .join(organizations, deals.c.organization_id == organizations.c.id)
        .join(contacts, deals.c.contact_id == contacts.c.id)
        .where(*where)
        .order_by(deals.c.position, deals.c.id)
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def detail(conn: Connection, id: int) -> dict:
    get_row(conn, deals, id, "deal")
    return listing(conn, deals.c.id == id)[0]


def check_links(conn: Connection, data: Deal) -> None:
    get_row(conn, organizations, data.organization_id, "organization")
    contact = get_row(conn, contacts, data.contact_id, "contact")
    if contact["organization_id"] != data.organization_id:
        raise invalid("contact_id", "Choose a main contact from this organization.")


def column(conn: Connection, stage: str) -> list[int]:
    query = select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    return list(conn.scalars(query))


def renumber(conn: Connection, ids: list[int]) -> None:
    for position, id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == id).values(position=position))


def place(conn: Connection, id: int, stage: str, position: int) -> None:
    """Put a card at a position in a column. A position past the end means the bottom."""
    ids = [other for other in column(conn, stage) if other != id]
    ids.insert(position, id)
    renumber(conn, ids)


def stage_fields(current: dict, stage: str) -> dict:
    """What changes along with the stage, and the history entry's source."""
    old = current["stage"]
    lost_from = None
    if stage == "lost":
        lost_from = "negotiation" if old == "won" else old
    return {"stage": stage, "probability": PROBABILITY[stage], "lost_from_stage": lost_from}


def record_change(conn: Connection, id: int, old: str, new: str) -> None:
    conn.execute(
        insert(stage_changes).values(
            deal_id=id, from_stage=old, to_stage=new, changed_at=clock.now()
        )
    )


def create(conn: Connection, data: Deal) -> dict:
    check_links(conn, data)
    values = data.model_dump()
    if data.stage in CLOSED:
        values["probability"] = PROBABILITY[data.stage]
        values["close_date"] = data.close_date or clock.today()
    else:
        if data.close_date is None:
            raise invalid("close_date", "Enter a close date.")
        if data.probability is None:
            values["probability"] = PROBABILITY[data.stage]
    values["lost_from_stage"] = "new" if data.stage == "lost" else None
    values.update(position=0, created_at=clock.now())
    id = conn.execute(insert(deals).values(values).returning(deals.c.id)).scalar_one()
    place(conn, id, data.stage, 0)
    return detail(conn, id)


def edit(conn: Connection, id: int, changes: dict) -> dict:
    """`changes` holds only the fields the user changed."""
    current = get_row(conn, deals, id, "deal")
    data = merged(Deal, current, changes)
    check_links(conn, data)
    if data.close_date is None:
        raise invalid("close_date", "Enter a close date.")
    values = data.model_dump()
    moved = data.stage != current["stage"]
    if moved:
        values.update(stage_fields(current, data.stage))
        if data.stage in CLOSED and "close_date" not in changes:
            values["close_date"] = clock.today()
    if data.stage not in CLOSED:
        entered = changes.get("probability")
        if entered is not None:
            values["probability"] = data.probability
        elif not moved:
            values["probability"] = current["probability"]
    else:
        values["probability"] = PROBABILITY[data.stage]
    conn.execute(update(deals).where(deals.c.id == id).values(values))
    if moved:
        record_change(conn, id, current["stage"], data.stage)
        place(conn, id, data.stage, 0)
        renumber(conn, column(conn, current["stage"]))
    return detail(conn, id)


def move(conn: Connection, id: int, target: Move) -> dict:
    """A drop on the board."""
    current = get_row(conn, deals, id, "deal")
    moved = target.stage != current["stage"]
    if moved:
        values = stage_fields(current, target.stage)
        if target.stage in CLOSED:
            values["close_date"] = clock.today()
        conn.execute(update(deals).where(deals.c.id == id).values(values))
        record_change(conn, id, current["stage"], target.stage)
    place(conn, id, target.stage, target.position)
    if moved:
        renumber(conn, column(conn, current["stage"]))
    return detail(conn, id)


def delete_impact(conn: Connection, id: int) -> dict:
    get_row(conn, deals, id, "deal")

    def count(table):
        return conn.scalar(select(func.count()).select_from(table).where(table.c.deal_id == id))

    return {"activities": count(activities), "stage_entries": count(stage_changes)}


def remove_many(conn: Connection, ids: list[int]) -> None:
    conn.execute(delete(activities).where(activities.c.deal_id.in_(ids)))
    conn.execute(delete(stage_changes).where(stage_changes.c.deal_id.in_(ids)))
    conn.execute(delete(deals).where(deals.c.id.in_(ids)))


def remove(conn: Connection, id: int) -> None:
    stage = get_row(conn, deals, id, "deal")["stage"]
    remove_many(conn, [id])
    renumber(conn, column(conn, stage))
