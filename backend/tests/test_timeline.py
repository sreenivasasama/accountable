def timeline(client, path, id):
    return [e["description"] for e in client.get(f"/api/{path}/{id}/timeline").json()]


def test_contact_timeline_includes_their_deals_newest_first(client, make):
    deal = make.deal()
    make.activity(
        contact_id=deal["contact_id"], description="older", happened_at="2026-06-01T09:00:00Z"
    )
    make.activity(deal_id=deal["id"], description="newer", happened_at="2026-06-02T09:00:00Z")
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})
    moved = "Moved from New to Qualified"
    assert timeline(client, "contacts", deal["contact_id"]) == [moved, "newer", "older"]
    assert timeline(client, "deals", deal["id"]) == [moved, "newer"]


def test_activity_edit_done_and_delete(client, make):
    deal = make.deal()
    id = make.activity(deal_id=deal["id"], follow_up_date="2026-06-20")["id"]
    assert (
        client.patch(
            f"/api/activities/{id}", json={"done": True, "description": "Edited"}
        ).status_code
        == 200
    )
    [entry] = client.get(f"/api/deals/{deal['id']}/timeline").json()
    assert (entry["description"], entry["done"], entry["follow_up_date"]) == (
        "Edited",
        True,
        "2026-06-20",
    )
    assert client.delete(f"/api/activities/{id}").status_code == 204
    assert timeline(client, "deals", deal["id"]) == []


def test_stage_entries_cannot_be_changed(client, make):
    deal = make.deal()
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "qualified"})
    [entry] = client.get(f"/api/deals/{deal['id']}/timeline").json()
    # There is no activity behind a stage entry, so there is nothing to edit or delete.
    assert client.delete(f"/api/activities/{entry['id']}").status_code == 404
