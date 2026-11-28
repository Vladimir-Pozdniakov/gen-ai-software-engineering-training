"""JSON parsing tests (5)."""
import json

from app.importers import ImportFormatError, parse_json
from tests.conftest import upload
import pytest


def test_import_sample_json(client, fixture_bytes):
    body = upload(client, "sample_tickets.json", fixture_bytes("sample_tickets.json")).json()
    assert body["total"] == 20 and body["successful"] == 20 and body["failed"] == 0


def test_json_wrapped_in_tickets_key_and_single_object():
    rec = {"subject": "s", "customer_id": "c"}
    assert len(parse_json(json.dumps({"tickets": [rec, rec]}).encode())) == 2
    assert len(parse_json(json.dumps(rec).encode())) == 1


def test_json_malformed_400(client, fixture_bytes):
    r = upload(client, "invalid_malformed.json", fixture_bytes("invalid_malformed.json"))
    assert r.status_code == 400 and "Invalid JSON" in r.json()["detail"]


def test_json_wrong_shape_rejected():
    with pytest.raises(ImportFormatError):
        parse_json(b'"just a string"')


def test_json_invalid_records_and_non_object_items(client, fixture_bytes):
    r = upload(client, "invalid_records.json", fixture_bytes("invalid_records.json")).json()
    assert r["failed"] == 3
    r = upload(client, "x.json", b'[1, "two"]').json()
    assert r["failed"] == 2 and "object" in r["errors"][0]["errors"][0]
