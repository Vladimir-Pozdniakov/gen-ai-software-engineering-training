"""End-to-end workflow tests (5)."""
from concurrent.futures import ThreadPoolExecutor

from tests.conftest import upload


def test_full_ticket_lifecycle(client, valid_payload):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    assert client.post(f"/tickets/{tid}/auto-classify").status_code == 200
    assert client.put(f"/tickets/{tid}", json={"status": "in_progress", "assigned_to": "agent.smith"}).status_code == 200
    resolved = client.put(f"/tickets/{tid}", json={"status": "resolved"}).json()
    assert resolved["resolved_at"] is not None
    assert client.put(f"/tickets/{tid}", json={"status": "closed"}).json()["status"] == "closed"
    assert client.delete(f"/tickets/{tid}").status_code == 204
    assert client.get(f"/tickets/{tid}").status_code == 404


def test_bulk_import_with_auto_classification(client, fixture_bytes):
    body = upload(client, "sample_tickets.csv", fixture_bytes("sample_tickets.csv"), auto_classify=True).json()
    assert body["successful"] == 50
    tickets = client.get("/tickets").json()
    assert all(t["classification"] is not None for t in tickets)
    cats = {t["category"] for t in tickets}
    assert {"account_access", "billing_question", "bug_report", "feature_request"} <= cats
    assert any(t["priority"] == "urgent" for t in tickets)


def test_concurrent_creates_and_reads(client, valid_payload):
    def create(i):
        return client.post("/tickets", json={**valid_payload, "customer_id": f"C{i}"}).status_code

    with ThreadPoolExecutor(max_workers=20) as pool:
        codes = list(pool.map(create, range(30)))
    assert codes == [201] * 30
    assert len(client.get("/tickets").json()) == 30


def test_concurrent_mixed_operations(client, valid_payload):
    ids = [client.post("/tickets", json=valid_payload).json()["id"] for _ in range(10)]

    def op(i):
        tid = ids[i % len(ids)]
        if i % 3 == 0:
            return client.get(f"/tickets/{tid}").status_code
        if i % 3 == 1:
            return client.put(f"/tickets/{tid}", json={"status": "in_progress"}).status_code
        return client.post(f"/tickets/{tid}/auto-classify").status_code

    with ThreadPoolExecutor(max_workers=24) as pool:
        codes = list(pool.map(op, range(24)))
    assert set(codes) == {200}


def test_combined_category_and_priority_filtering(client, fixture_bytes):
    upload(client, "s.csv", fixture_bytes("sample_tickets.csv"), auto_classify=True)
    all_t = client.get("/tickets").json()
    expected = [t for t in all_t if t["category"] == "technical_issue" and t["priority"] == "urgent"]
    assert expected
    got = client.get("/tickets", params={"category": "technical_issue", "priority": "urgent"}).json()
    assert {t["id"] for t in got} == {t["id"] for t in expected}
    assert all(t["category"] == "technical_issue" and t["priority"] == "urgent" for t in got)
