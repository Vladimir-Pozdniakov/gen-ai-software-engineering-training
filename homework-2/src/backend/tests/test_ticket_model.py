"""Data validation tests (9)."""
import json

import pytest
from pydantic import ValidationError

from app.models import Ticket, TicketCreate
from tests.conftest import upload


def make(**over):
    base = dict(
        customer_id="C1", customer_email="a@b.com", customer_name="A",
        subject="Subject", description="A long enough description.",
    )
    base.update(over)
    return base


def test_valid_ticket_defaults():
    t = Ticket(**TicketCreate(**make()).model_dump())
    assert t.status.value == "new" and t.priority.value == "medium"
    assert t.created_at and t.resolved_at is None and t.tags == []


def test_invalid_email_rejected():
    with pytest.raises(ValidationError):
        TicketCreate(**make(customer_email="no-at-sign"))


@pytest.mark.parametrize("subject", ["", "x" * 201])
def test_subject_length_bounds(subject):
    with pytest.raises(ValidationError):
        TicketCreate(**make(subject=subject))


def test_subject_max_length_accepted():
    assert TicketCreate(**make(subject="x" * 200)).subject == "x" * 200


@pytest.mark.parametrize("description", ["too short", "x" * 2001])
def test_description_length_bounds(description):
    with pytest.raises(ValidationError):
        TicketCreate(**make(description=description))


def test_invalid_enums_rejected():
    for field, value in [("category", "x"), ("priority", "x"), ("status", "x")]:
        with pytest.raises(ValidationError):
            TicketCreate(**make(**{field: value}))


def test_invalid_metadata_enums_rejected():
    with pytest.raises(ValidationError):
        TicketCreate(**make(metadata={"source": "carrier_pigeon"}))
    with pytest.raises(ValidationError):
        TicketCreate(**make(metadata={"device_type": "toaster"}))


def test_blank_required_strings_rejected():
    with pytest.raises(ValidationError):
        TicketCreate(**make(customer_name="   "))


def test_ids_are_unique_uuids():
    a = Ticket(**make())
    b = Ticket(**make())
    assert a.id != b.id and len(a.id) == 36


# Regression: the API counted surrounding spaces, so it accepted descriptions the UI rejects.
@pytest.mark.parametrize("description", [" " * 10, "\n\t " * 5, "help      ", "   too short   "])
def test_padded_or_blank_description_rejected(client, valid_payload, description):
    assert client.post("/tickets", json={**valid_payload, "description": description}).status_code == 422

    tid = client.post("/tickets", json=valid_payload).json()["id"]
    assert client.put(f"/tickets/{tid}", json={"description": description}).status_code == 422
    assert client.get(f"/tickets/{tid}").json()["description"] == valid_payload["description"]

    body = upload(client, "t.json", json.dumps([{**valid_payload, "description": description}]).encode()).json()
    assert body["successful"] == 0 and body["errors"][0]["errors"][0].startswith("description")


def test_description_with_ten_characters_after_trimming_kept_as_sent():
    assert TicketCreate(**make(description="  0123456789  ")).description == "  0123456789  "
