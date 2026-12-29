from sqlalchemy import Connection, delete, func, insert, or_, select, update

from app import clock
from app.models import Organization
from app.schema import activities, contacts, deals, organizations
from app.services import contacts as contact_service
from app.services import deals as deal_service
from app.services.common import get_row, merged


def listing(conn: Connection) -> list[dict]:
    def count(table):
        query = select(func.count()).where(table.c.organization_id == organizations.c.id)
        return query.scalar_subquery()

    query = select(
        organizations, count(contacts).label("contact_count"), count(deals).label("deal_count")
    ).order_by(organizations.c.name)
    return [dict(row) for row in conn.execute(query).mappings()]


def detail(conn: Connection, id: int) -> dict:
    return {
        **get_row(conn, organizations, id, "organization"),
        "contacts": contact_service.listing(conn, contacts.c.organization_id == id),
        "deals": deal_service.listing(conn, deals.c.organization_id == id),
    }


def create(conn: Connection, data: Organization) -> dict:
    values = {**data.model_dump(), "created_at": clock.now()}
    id = conn.execute(insert(organizations).values(values)).inserted_primary_key[0]
    return detail(conn, id)


def edit(conn: Connection, id: int, changes: dict) -> dict:
    data = merged(Organization, get_row(conn, organizations, id, "organization"), changes)
    conn.execute(update(organizations).where(organizations.c.id == id).values(data.model_dump()))
    return detail(conn, id)


def owned(conn: Connection, id: int):
    contact_ids = list(conn.scalars(select(contacts.c.id).where(contacts.c.organization_id == id)))
    deal_ids = list(conn.scalars(select(deals.c.id).where(deals.c.organization_id == id)))
    theirs = or_(activities.c.contact_id.in_(contact_ids), activities.c.deal_id.in_(deal_ids))
    return contact_ids, deal_ids, theirs


def delete_impact(conn: Connection, id: int) -> dict:
    get_row(conn, organizations, id, "organization")
    contact_ids, deal_ids, theirs = owned(conn, id)
    count = conn.scalar(select(func.count()).select_from(activities).where(theirs))
    return {"contacts": len(contact_ids), "deals": len(deal_ids), "activities": count}


def remove(conn: Connection, id: int) -> None:
    get_row(conn, organizations, id, "organization")
    _, deal_ids, theirs = owned(conn, id)
    conn.execute(delete(activities).where(theirs))
    deal_service.remove_many(conn, deal_ids)
    for stage in {"new", "qualified", "proposal", "negotiation", "won", "lost"}:
        deal_service.renumber(conn, deal_service.column(conn, stage))
    conn.execute(delete(contacts).where(contacts.c.organization_id == id))
    conn.execute(delete(organizations).where(organizations.c.id == id))
