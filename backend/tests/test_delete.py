def test_organization_takes_everything_with_it(client, make):
    deal = make.deal()
    make.activity(deal_id=deal["id"])
    make.activity(contact_id=deal["contact_id"])
    url = f"/api/organizations/{deal['organization_id']}"
    assert client.get(f"{url}/delete-impact").json() == {"contacts": 1, "deals": 1, "activities": 2}
    assert client.delete(url).status_code == 204
    for path in ("organizations", "contacts", "deals"):
        assert client.get(f"/api/{path}").json() == []
    assert client.get("/api/dashboard").json()["recent"] == []


def test_a_main_contact_cannot_be_deleted(client, make):
    deal = make.deal()
    url = f"/api/contacts/{deal['contact_id']}"
    impact = client.get(f"{url}/delete-impact").json()
    assert impact["blocking_deals"] == [{"id": deal["id"], "name": "Portal"}]
    assert client.delete(url).status_code == 409
    client.delete(f"/api/deals/{deal['id']}")
    assert client.delete(url).status_code == 204


def test_deal_delete_removes_activities_and_stage_entries(client, make):
    deal = make.deal()
    make.activity(deal_id=deal["id"])
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"})
    url = f"/api/deals/{deal['id']}"
    assert client.get(f"{url}/delete-impact").json() == {"activities": 1, "stage_entries": 1}
    assert client.delete(url).status_code == 204
    assert client.get("/api/dashboard").json()["recent"] == []
    assert client.get(url).status_code == 404
