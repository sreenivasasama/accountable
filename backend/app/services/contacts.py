from sqlalchemy import Connection, delete, func, insert, select, update

from app import clock
from app.errors import AppError
from app.models import Contact
from app.schema import activities, contacts, deals, organizations
from app.services import deals as deal_service
from app.services.common import get_row, merged


def listing(conn: Connection, *where) -> list[dict]:
    query = (
        select(contacts, organizations.c.name.label("organization_name"))
        .join(organizations)
        .where(*where)
        .order_by(contacts.c.name)
    )
    return [dict(row) for row in conn.execute(query).mappings()]


def detail(conn: Connection, id: int) -> dict:
    get_row(conn, contacts, id, "contact")
    return {
        **listing(conn, contacts.c.id == id)[0],
        "deals": deal_service.listing(conn, deals.c.contact_id == id),
    }


def create(conn: Connection, data: Contact) -> dict:
    get_row(conn, organizations, data.organization_id, "organization")
    values = {**data.model_dump(), "created_at": clock.now()}
    id = conn.execute(insert(contacts).values(values).returning(contacts.c.id)).scalar_one()
    return detail(conn, id)


def main_contact_of(conn: Connection, id: int) -> list[dict]:
    query = select(deals.c.id, deals.c.name).where(deals.c.contact_id == id).order_by(deals.c.name)
    return [dict(row) for row in conn.execute(query).mappings()]


def edit(conn: Connection, id: int, changes: dict) -> dict:
    current = get_row(conn, contacts, id, "contact")
    data = merged(Contact, current, changes)
    get_row(conn, organizations, data.organization_id, "organization")
    if data.organization_id != current["organization_id"] and main_contact_of(conn, id):
        message = "This contact is the main contact on a deal, so their organization cannot change."
        raise AppError(409, message, {"organization_id": message})
    conn.execute(update(contacts).where(contacts.c.id == id).values(data.model_dump()))
    return detail(conn, id)


def delete_impact(conn: Connection, id: int) -> dict:
    get_row(conn, contacts, id, "contact")
    count = select(func.count()).select_from(activities).where(activities.c.contact_id == id)
    return {"activities": conn.scalar(count), "blocking_deals": main_contact_of(conn, id)}


def remove(conn: Connection, id: int) -> None:
    get_row(conn, contacts, id, "contact")
    if main_contact_of(conn, id):
        raise AppError(409, "This contact is the main contact on a deal, so cannot be deleted.")
    conn.execute(delete(activities).where(activities.c.contact_id == id))
    conn.execute(delete(contacts).where(contacts.c.id == id))
