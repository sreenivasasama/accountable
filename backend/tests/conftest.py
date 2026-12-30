import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete

from app import db
from app.main import app
from app.schema import metadata

TODAY = "2026-06-15"


@pytest.fixture
def database(tmp_path, monkeypatch):
    """A new database of its own for each test, with a fixed date."""
    monkeypatch.setenv("ACCOUNTABLE_DB", str(tmp_path / "test.db"))
    monkeypatch.setenv("ACCOUNTABLE_TODAY", TODAY)


@pytest.fixture
def client(database):
    """The API over an empty database."""
    db.init()
    with db.get_engine().begin() as conn:
        for table in reversed(metadata.sorted_tables):
            conn.execute(delete(table))
    with TestClient(app) as client:
        yield client


@pytest.fixture
def make(client):
    """Create records through the API with sensible defaults."""

    class Make:
        def post(self, path, **body):
            response = client.post(f"/api/{path}", json=body)
            assert response.status_code == 201, response.text
            return response.json()

        def organization(self, name="Acme", **fields):
            return self.post("organizations", name=name, **fields)

        def contact(self, organization=None, **fields):
            organization = organization or self.organization()
            return self.post(
                "contacts", **{"name": "Ana", "organization_id": organization["id"], **fields}
            )

        def deal(self, contact=None, **fields):
            contact = contact or self.contact()
            return self.post(
                "deals",
                **{
                    "name": "Portal",
                    "organization_id": contact["organization_id"],
                    "contact_id": contact["id"],
                    "value_cents": 100_000,
                    "close_date": "2026-07-01",
                    **fields,
                },
            )

        def activity(self, **fields):
            return self.post("activities", **{"type": "note", "description": "Hello", **fields})

    return Make()
