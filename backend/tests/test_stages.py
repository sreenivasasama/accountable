TODAY = "2026-06-15"


def patch(client, deal, **changes):
    response = client.patch(f"/api/deals/{deal['id']}", json=changes)
    assert response.status_code == 200, response.text
    return response.json()


def history(client, deal):
    return [e["description"] for e in client.get(f"/api/deals/{deal['id']}/timeline").json()]


def test_probability_follows_the_stage_unless_set_by_hand(client, make):
    deal = make.deal()
    assert deal["probability"] == 10
    assert patch(client, deal, probability=33)["probability"] == 33
    assert patch(client, deal, name="Renamed")["probability"] == 33
    assert patch(client, deal, stage="proposal")["probability"] == 50
    assert patch(client, deal, stage="negotiation", probability=80)["probability"] == 80


def test_won_and_lost_are_fixed(client, make):
    deal = make.deal(stage="won", probability=5, close_date=None)
    assert (deal["probability"], deal["close_date"]) == (100, TODAY)
    assert patch(client, deal, probability=20)["probability"] == 100
    assert patch(client, deal, stage="lost", probability=60)["probability"] == 0


def test_closing_sets_today_and_reopening_keeps_it(client, make):
    deal = make.deal()
    assert patch(client, deal, stage="won")["close_date"] == TODAY
    assert patch(client, deal, close_date="2026-05-01")["close_date"] == "2026-05-01"
    assert patch(client, deal, stage="qualified")["close_date"] == "2026-05-01"


def test_a_close_date_entered_while_closing_is_kept(client, make):
    assert (
        patch(client, make.deal(), stage="won", close_date="2026-03-03")["close_date"]
        == "2026-03-03"
    )


def test_each_stage_change_adds_one_entry(client, make):
    deal = make.deal(stage="proposal")
    assert history(client, deal) == []
    patch(client, deal, stage="negotiation")
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "position": 0})
    assert history(client, deal) == ["Moved from Proposal to Negotiation"]


def test_lost_from_stage(client, make):
    contact = make.contact()
    assert make.deal(contact, stage="lost")["lost_from_stage"] == "new"
    assert (
        patch(client, make.deal(contact, stage="proposal"), stage="lost")["lost_from_stage"]
        == "proposal"
    )
    assert (
        patch(client, make.deal(contact, stage="won"), stage="lost")["lost_from_stage"]
        == "negotiation"
    )
