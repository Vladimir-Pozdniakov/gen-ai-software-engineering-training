"""CSV parsing tests (6)."""
from app.importers import ImportFormatError, parse_csv
from tests.conftest import upload
import pytest


def test_import_sample_csv_all_valid(client, fixture_bytes):
    r = upload(client, "sample_tickets.csv", fixture_bytes("sample_tickets.csv"))
    assert r.status_code == 200
    assert r.json()["total"] == 50 and r.json()["successful"] == 50 and r.json()["failed"] == 0
    assert len(client.get("/tickets").json()) == 50


def test_csv_folds_metadata_and_tags(fixture_bytes):
    rows = parse_csv(fixture_bytes("sample_tickets.csv"))
    assert "metadata" in rows[0] and "source" in rows[0]["metadata"]
    assert isinstance(rows[0]["tags"], list)


def test_csv_invalid_records_reported(client, fixture_bytes):
    r = upload(client, "invalid_records.csv", fixture_bytes("invalid_records.csv"))
    body = r.json()
    assert body["total"] == 3 and body["failed"] == 3 and body["successful"] == 0
    assert body["errors"][0]["record"] == 1


def test_csv_empty_file_400(client, fixture_bytes):
    r = upload(client, "invalid_empty.csv", fixture_bytes("invalid_empty.csv"))
    assert r.status_code == 400 and "empty" in r.json()["detail"].lower()


def test_csv_non_utf8_rejected():
    with pytest.raises(ImportFormatError):
        parse_csv(b"\xff\xfe\x00bad")


def test_csv_extra_cells_reported_and_partial_success(client):
    """An unquoted comma used to cut off the text while the row counted as successful."""
    content = (
        b"customer_id,customer_email,customer_name,subject,description\n"
        b"C1,a@b.com,A,Hello,The app crashes, then loses data\n"
        b"C2,a@b.com,B,Hello,This is a valid description\n"
    )
    body = upload(client, "mixed.csv", content).json()
    assert body["successful"] == 1 and body["failed"] == 1
    assert body["errors"][0]["record"] == 1
    assert "more cells than" in body["errors"][0]["errors"][0]
    assert [t["customer_id"] for t in client.get("/tickets").json()] == ["C2"]
