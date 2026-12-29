from sqlalchemy import delete, func, select

from app import clock, db, schema


def count(table, *where):
    with db.get_engine().connect() as conn:
        return conn.scalar(select(func.count()).select_from(table).where(*where))


def rows(table):
    with db.get_engine().connect() as conn:
        return conn.execute(select(table).order_by(table.c.id)).all()


def test_new_database_gets_sample_data(database):
    db.init()
    assert count(schema.organizations) == 12
    assert count(schema.contacts) == 35
    for stage in schema.STAGES:
        assert count(schema.deals, schema.deals.c.stage == stage) > 0
    for status in schema.STATUSES:
        assert count(schema.contacts, schema.contacts.c.status == status) >= 10
    late = schema.deals.c.stage.not_in(schema.CLOSED), schema.deals.c.close_date < clock.today()
    assert count(schema.deals, *late) == 4


def test_existing_database_is_left_alone(database):
    db.init()
    with db.get_engine().begin() as conn:
        conn.execute(delete(schema.activities))
    db.init()
    assert count(schema.activities) == 0


def test_reset_gives_the_same_records_again(database):
    db.init()
    first = [(r.name, r.stage, r.value_cents, r.close_date) for r in rows(schema.deals)]
    with db.get_engine().begin() as conn:
        conn.execute(delete(schema.activities))
    db.reset()
    assert [(r.name, r.stage, r.value_cents, r.close_date) for r in rows(schema.deals)] == first
    assert count(schema.activities) == 80


def test_every_main_contact_belongs_to_the_deal_organization(database):
    db.init()
    contacts = {c.id: c.organization_id for c in rows(schema.contacts)}
    assert all(contacts[d.contact_id] == d.organization_id for d in rows(schema.deals))
