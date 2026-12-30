import pytest


def errors(response, status=422):
    assert response.status_code == status, response.text
    return response.json()["errors"]


def test_required_text_is_trimmed_and_cannot_be_blank(client, make):
    assert "name" in errors(client.post("/api/organizations", json={"name": "   "}))
    assert make.organization("  Acme ")["name"] == "Acme"
    assert make.organization("Acme")["id"]  # duplicate names are allowed
    organization = make.organization()
    assert "name" in errors(
        client.patch(f"/api/organizations/{organization['id']}", json={"name": None})
    )


@pytest.mark.parametrize(
    "field,value",
    [("value_cents", -1), ("value_cents", 1.5), ("probability", 101), ("stage", "maybe")],
)
def test_deal_limits(client, make, field, value):
    deal = make.deal(value_cents=0)
    assert field in errors(client.patch(f"/api/deals/{deal['id']}", json={field: value}))


def test_open_deals_need_a_close_date(client, make):
    deal = make.deal()
    assert "close_date" in errors(
        client.patch(f"/api/deals/{deal['id']}", json={"close_date": None})
    )


def test_main_contact_belongs_to_the_organization(client, make):
    deal = make.deal()
    other = make.contact(make.organization("Other"))
    url = f"/api/deals/{deal['id']}"
    assert "contact_id" in errors(client.patch(url, json={"contact_id": other["id"]}))
    assert "contact_id" in errors(
        client.patch(url, json={"organization_id": other["organization_id"]})
    )
    body = {"organization_id": other["organization_id"], "contact_id": other["id"]}
    assert client.patch(url, json=body).status_code == 200


def test_a_main_contact_cannot_change_organization(client, make):
    contact = make.contact()
    make.deal(contact)
    body = {"organization_id": make.organization("Other")["id"]}
    assert "organization_id" in errors(
        client.patch(f"/api/contacts/{contact['id']}", json=body), 409
    )


def test_an_activity_belongs_to_exactly_one_record(client, make):
    deal = make.deal()
    body = {"type": "call", "description": "x"}
    errors(client.post("/api/activities", json=body))
    errors(
        client.post(
            "/api/activities",
            json={**body, "deal_id": deal["id"], "contact_id": deal["contact_id"]},
        )
    )
