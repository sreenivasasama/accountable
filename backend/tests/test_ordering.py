def names(client, stage):
    cards = [d for d in client.get("/api/deals").json() if d["stage"] == stage]
    assert [d["position"] for d in cards] == list(range(len(cards)))
    return [d["name"] for d in cards]


def build(make, stage="new", labels="abc"):
    contact = make.contact()
    # Each new card goes to the top, so add them bottom first.
    return {label: make.deal(contact, name=label, stage=stage) for label in reversed(labels)}


def move(client, deal, stage, position):
    response = client.post(
        f"/api/deals/{deal['id']}/move", json={"stage": stage, "position": position}
    )
    assert response.status_code == 200, response.text


def test_new_cards_go_to_the_top(client, make):
    build(make)
    assert names(client, "new") == ["a", "b", "c"]


def test_move_within_a_column(client, make):
    deals = build(make)
    move(client, deals["a"], "new", 2)
    assert names(client, "new") == ["b", "c", "a"]
    move(client, deals["a"], "new", 1)
    assert names(client, "new") == ["b", "a", "c"]
    move(client, deals["c"], "new", 0)
    assert names(client, "new") == ["c", "b", "a"]


def test_move_across_columns(client, make):
    deals = build(make)
    move(client, deals["b"], "proposal", 0)
    move(client, deals["a"], "proposal", 9)
    move(client, deals["c"], "proposal", 1)
    assert names(client, "proposal") == ["b", "c", "a"]
    assert names(client, "new") == []


def test_edit_and_delete_keep_positions(client, make):
    deals = build(make)
    client.patch(f"/api/deals/{deals['b']['id']}", json={"stage": "qualified"})
    assert names(client, "new") == ["a", "c"]
    client.delete(f"/api/deals/{deals['a']['id']}")
    assert names(client, "new") == ["c"]
    assert names(client, "qualified") == ["b"]
