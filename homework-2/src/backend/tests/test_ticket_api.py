"""API endpoint tests (11)."""
import json
import uuid

import pytest

from tests.conftest import upload


def test_create_ticket_returns_201(client, valid_payload):
    r = client.post("/tickets", json=valid_payload)
    assert r.status_code == 201
    body = r.json()
    uuid.UUID(body["id"])
    assert body["status"] == "new" and body["priority"] == "medium" and body["category"] == "other"


def test_create_ticket_invalid_returns_422(client, valid_payload):
    valid_payload["customer_email"] = "bad"
    assert client.post("/tickets", json=valid_payload).status_code == 422


def test_create_ticket_auto_classify_flag(client, valid_payload):
    r = client.post("/tickets", params={"auto_classify": True}, json=valid_payload)
    assert r.status_code == 201
    assert r.json()["category"] == "account_access"
    assert r.json()["priority"] == "urgent"
    assert r.json()["classification_confidence"] > 0


def test_get_ticket(client, valid_payload):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    r = client.get(f"/tickets/{tid}")
    assert r.status_code == 200 and r.json()["id"] == tid


def test_get_missing_ticket_404(client):
    assert client.get(f"/tickets/{uuid.uuid4()}").status_code == 404


def test_list_tickets(client, valid_payload):
    for _ in range(3):
        client.post("/tickets", json=valid_payload)
    r = client.get("/tickets")
    assert r.status_code == 200 and len(r.json()) == 3


def test_list_filters_and_search(client, valid_payload):
    client.post("/tickets", json={**valid_payload, "category": "billing_question", "priority": "high"})
    client.post("/tickets", json={**valid_payload, "status": "resolved", "subject": "Unique needle"})
    assert len(client.get("/tickets", params={"category": "billing_question"}).json()) == 1
    assert len(client.get("/tickets", params={"priority": "high"}).json()) == 1
    assert len(client.get("/tickets", params={"status": "resolved"}).json()) == 1
    assert len(client.get("/tickets", params={"q": "needle"}).json()) == 1
    assert client.get("/tickets", params={"category": "nope"}).status_code == 422


def test_update_ticket(client, valid_payload):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    r = client.put(f"/tickets/{tid}", json={"status": "in_progress", "assigned_to": "agent.smith"})
    assert r.status_code == 200
    assert r.json()["status"] == "in_progress" and r.json()["assigned_to"] == "agent.smith"
    assert r.json()["subject"] == valid_payload["subject"]


def test_update_resolved_sets_resolved_at(client, valid_payload):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    r = client.put(f"/tickets/{tid}", json={"status": "resolved", "metadata": {"browser": "Firefox"}})
    assert r.json()["resolved_at"] is not None
    assert r.json()["metadata"]["browser"] == "Firefox"
    r = client.put(f"/tickets/{tid}", json={"status": "in_progress"})
    assert r.json()["resolved_at"] is None


def test_update_missing_ticket_404(client):
    assert client.put(f"/tickets/{uuid.uuid4()}", json={"status": "closed"}).status_code == 404


def test_delete_ticket(client, valid_payload):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    assert client.delete(f"/tickets/{tid}").status_code == 204
    assert client.get(f"/tickets/{tid}").status_code == 404
    assert client.delete(f"/tickets/{tid}").status_code == 404


# --- Regression tests for bugs found in review ---

def test_update_rejects_null_for_required_fields(client, valid_payload):
    """PUT {"subject": null} used to return 200 and later break GET /tickets?q=..."""
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    for field in ("subject", "description", "customer_email", "category", "priority", "status", "tags", "metadata"):
        assert client.put(f"/tickets/{tid}", json={field: None}).status_code == 422, field
    assert client.get(f"/tickets/{tid}").json()["subject"] == valid_payload["subject"]
    assert client.get("/tickets", params={"q": "x"}).status_code == 200


def test_update_allows_null_assigned_to_to_unassign(client, valid_payload):
    tid = client.post("/tickets", json={**valid_payload, "assigned_to": "agent.smith"}).json()["id"]
    r = client.put(f"/tickets/{tid}", json={"assigned_to": None})
    assert r.status_code == 200 and r.json()["assigned_to"] is None


def test_update_rejects_blank_strings(client, valid_payload):
    """PUT {"subject": "   "} used to be accepted (blank check only ran on create)."""
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    for field in ("subject", "customer_id", "customer_name"):
        assert client.put(f"/tickets/{tid}", json={field: "   "}).status_code == 422, field
    assert client.get(f"/tickets/{tid}").json()["subject"] == valid_payload["subject"]


def test_update_metadata_keeps_unsent_fields(client, valid_payload):
    """PUT {"metadata": {"browser": ...}} used to null source and device_type."""
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    r = client.put(f"/tickets/{tid}", json={"metadata": {"browser": "Firefox"}})
    assert r.json()["metadata"] == {"source": "web_form", "browser": "Firefox", "device_type": "desktop"}
    r = client.put(f"/tickets/{tid}", json={"metadata": {"browser": None}})
    assert r.json()["metadata"] == {"source": "web_form", "browser": None, "device_type": "desktop"}


@pytest.mark.parametrize("status", ["resolved", "closed"])
def test_create_and_import_set_resolved_at(client, valid_payload, status):
    created = client.post("/tickets", json={**valid_payload, "status": status}).json()
    assert created["resolved_at"] is not None
    upload(client, "t.json", json.dumps([{**valid_payload, "status": status}]).encode())
    assert all(t["resolved_at"] for t in client.get("/tickets").json())
    # A later edit must not move the resolution time.
    r = client.put(f"/tickets/{created['id']}", json={"status": status, "subject": "Typo fixed"})
    assert r.json()["resolved_at"] == created["resolved_at"]


def test_open_ticket_has_no_resolved_at(client, valid_payload):
    assert client.post("/tickets", json=valid_payload).json()["resolved_at"] is None
