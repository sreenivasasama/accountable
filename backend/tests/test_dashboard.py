from datetime import date

from app.services.dashboard import last_months


def test_months_cross_the_year_end():
    months = last_months(date(2027, 1, 1))
    assert (months[0], months[-2], months[-1], len(months)) == ("2026-02", "2026-12", "2027-01", 12)


def test_figures(client, make):
    contact = make.contact()
    make.deal(contact, value_cents=101, probability=50)
    make.deal(contact, value_cents=101, probability=50, stage="proposal")
    make.deal(contact, value_cents=1000, stage="won", close_date="2026-06-01")
    make.deal(contact, value_cents=2000, stage="won", close_date="2025-07-01")
    make.deal(contact, value_cents=4000, stage="won", close_date="2025-06-30")  # too old
    lost = make.deal(contact, value_cents=500, stage="proposal")
    client.patch(f"/api/deals/{lost['id']}", json={"stage": "lost"})

    figures = client.get("/api/dashboard").json()
    assert (figures["open_count"], figures["open_value_cents"]) == (2, 202)
    assert figures["expected_cents"] == 101  # rounded once, not per deal
    assert figures["won_this_month"] == {"month": "2026-06", "count": 1, "revenue_cents": 1000}
    assert figures["by_month"][0] == {"month": "2025-07", "count": 1, "revenue_cents": 2000}
    assert sum(m["count"] for m in figures["by_month"]) == 2
    assert [f["value_cents"] for f in figures["funnel"]] == [7702, 7601, 7601, 7000, 7000]


def test_follow_ups_and_recent(client, make):
    deal = make.deal()
    for n in range(12):
        make.activity(
            deal_id=deal["id"], description=str(n), happened_at=f"2026-06-01T{n:02d}:00:00Z"
        )
    make.activity(deal_id=deal["id"], description="far", follow_up_date="2027-01-01")
    make.activity(deal_id=deal["id"], description="overdue", follow_up_date="2026-06-01")
    make.activity(
        deal_id=deal["id"], description="finished", follow_up_date="2026-06-02", done=True
    )
    figures = client.get("/api/dashboard").json()
    assert [f["description"] for f in figures["follow_ups"]] == ["overdue", "far"]
    assert len(figures["recent"]) == 10
