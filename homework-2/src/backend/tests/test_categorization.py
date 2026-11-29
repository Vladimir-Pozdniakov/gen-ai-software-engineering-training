"""Classification tests (10)."""
import logging
import uuid

import pytest

from app.classifier import classify


@pytest.mark.parametrize("subject,body,category", [
    ("Login problem", "I forgot my password and 2FA fails", "account_access"),
    ("App crash", "The app shows an error and a crash on launch", "technical_issue"),
    ("Refund", "Please refund the duplicate payment on my invoice", "billing_question"),
    ("Idea", "Feature request: please add an enhancement for exports", "feature_request"),
    ("Defect", "Steps to reproduce: click save. Expected saved, actual blank. Bug.", "bug_report"),
    ("Hello", "Just wanted to say thanks for the great service!", "other"),
])
def test_category_detection(subject, body, category):
    assert classify(subject, body).category.value == category


@pytest.mark.parametrize("text,priority", [
    ("production down, this is critical", "urgent"),
    ("This is important, please fix asap", "high"),
    ("A minor cosmetic glitch", "low"),
    ("Please update my address on file", "medium"),
])
def test_priority_rules(text, priority):
    assert classify("Subject", text).priority.value == priority


def test_urgent_beats_lower_priorities():
    assert classify("x", "important but critical security issue").priority.value == "urgent"


def test_confidence_reasoning_and_keywords():
    r = classify("Login", "password reset and 2fa problems, critical")
    assert 0 <= r.confidence <= 1 and r.confidence > 0.5
    assert "password" in r.keywords_found and "critical" in r.keywords_found
    assert "account_access" in r.reasoning
    assert classify("Hi", "nothing relevant here at all").confidence < 0.5


def test_curly_apostrophe_matches():
    assert classify("x", "I can’t access my account").priority.value == "urgent"


def test_endpoint_returns_classification_and_persists(client, valid_payload):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    r = client.post(f"/tickets/{tid}/auto-classify")
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"category", "priority", "confidence", "reasoning", "keywords_found"}
    stored = client.get(f"/tickets/{tid}").json()
    assert stored["category"] == body["category"] and stored["classification_confidence"] == body["confidence"]


def test_endpoint_404_for_unknown_ticket(client):
    assert client.post(f"/tickets/{uuid.uuid4()}/auto-classify").status_code == 404


def test_manual_override_after_classification(client, valid_payload):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    client.post(f"/tickets/{tid}/auto-classify")
    r = client.put(f"/tickets/{tid}", json={"category": "billing_question", "priority": "low"})
    assert r.json()["category"] == "billing_question" and r.json()["priority"] == "low"
    assert r.json()["classification_confidence"] is not None


def test_decisions_are_logged(client, valid_payload, caplog):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    with caplog.at_level(logging.INFO, logger="classification"):
        client.post(f"/tickets/{tid}/auto-classify")
    assert any("category=account_access" in m for m in caplog.messages)


def test_import_with_auto_classify_flag(client, fixture_bytes):
    from tests.conftest import upload
    upload(client, "s.json", fixture_bytes("sample_tickets.json"), auto_classify=True)
    assert all(t["classification_confidence"] is not None for t in client.get("/tickets").json())


# --- Regression tests for bug found in review (substring matches) ---

def test_keywords_match_whole_words_only():
    """'debug' must not count as 'bug'; '1500 dollars' must not match '500'."""
    r = classify("Debugging help", "Please help me debug my script, it is a nice day")
    assert "bug" not in r.keywords_found and r.category.value != "bug_report"
    r = classify("Pricing", "The plan costs 1500 dollars per year for our team")
    assert "500" not in r.keywords_found and r.category.value != "technical_issue"
    # Also: 'terrorist' must not match 'error', 'reset' must not match 'preset'
    assert classify("x", "terrorist preset spreadsheet").category.value == "other"


def test_whole_word_matching_still_finds_real_keywords_and_plurals():
    assert classify("Server", "We get a 500 error on the server").category.value == "technical_issue"
    assert "bug" in classify("x", "Found a bug in checkout").keywords_found
    assert "bug" in classify("x", "Found several bugs.").keywords_found
    assert "error" in classify("x", "Errors everywhere!").keywords_found


def _messages(caplog):
    return [r.getMessage() for r in caplog.records if r.name == "classification"]


def test_decision_log_names_the_ticket(client, valid_payload, caplog):
    with caplog.at_level(logging.INFO, logger="classification"):
        created = client.post("/tickets", params={"auto_classify": True}, json=valid_payload).json()
        plain = client.post("/tickets", json=valid_payload).json()
        client.post(f"/tickets/{plain['id']}/auto-classify")
    for tid in (created["id"], plain["id"]):
        assert any(m.startswith(f"classified ticket={tid} ") for m in _messages(caplog))


def test_manual_override_is_logged_only_when_a_value_changes(client, valid_payload, caplog):
    tid = client.post("/tickets", json=valid_payload).json()["id"]
    with caplog.at_level(logging.INFO, logger="classification"):
        # The edit form resends unchanged values, which is not an override.
        client.put(f"/tickets/{tid}", json={"category": "other", "priority": "medium", "subject": "New"})
        assert _messages(caplog) == []
        client.put(f"/tickets/{tid}", json={"category": "billing_question", "priority": "medium"})
    assert _messages(caplog) == [f"manual override ticket={tid} category: other -> billing_question"]
