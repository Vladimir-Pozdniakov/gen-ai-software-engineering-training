"""XML parsing tests (5)."""
from app.importers import ImportFormatError, detect_format, parse_xml
from tests.conftest import upload
import pytest


def test_import_sample_xml(client, fixture_bytes):
    body = upload(client, "sample_tickets.xml", fixture_bytes("sample_tickets.xml")).json()
    assert body["total"] == 30 and body["successful"] == 30 and body["failed"] == 0


def test_xml_parses_tags_and_metadata(fixture_bytes):
    rec = parse_xml(fixture_bytes("sample_tickets.xml"))[0]
    assert isinstance(rec["tags"], list) and len(rec["tags"]) == 2
    assert set(rec["metadata"]) == {"source", "browser", "device_type"}


def test_xml_malformed_400(client, fixture_bytes):
    r = upload(client, "invalid_malformed.xml", fixture_bytes("invalid_malformed.xml"))
    assert r.status_code == 400 and "Invalid XML" in r.json()["detail"]


def test_xml_invalid_records_reported(client, fixture_bytes):
    body = upload(client, "invalid_records.xml", fixture_bytes("invalid_records.xml")).json()
    assert body["failed"] == 3 and body["successful"] == 0


def test_unsupported_format_and_content_type_detection(client):
    with pytest.raises(ImportFormatError):
        parse_xml(b"<a><b></a>")
    assert detect_format("noext", "application/json") == "json"
    r = upload(client, "notes.txt", b"hello")
    assert r.status_code == 400 and "Unsupported" in r.json()["detail"]


def _xml_ticket(extra):
    return (
        "<tickets><ticket><customer_id>C1</customer_id><customer_email>a@b.com</customer_email>"
        "<customer_name>A</customer_name><subject>Hello</subject>"
        f"<description>This is a valid description</description>{extra}</ticket></tickets>"
    ).encode()


def test_xml_text_tags_are_kept(client):
    """<tags>vip,web</tags> used to be silently stored as an empty list."""
    body = upload(client, "t.xml", _xml_ticket("<tags>vip,web</tags>")).json()
    assert body["successful"] == 1
    assert client.get("/tickets").json()[0]["tags"] == ["vip", "web"]


def test_xml_text_metadata_is_reported(client):
    body = upload(client, "t.xml", _xml_ticket("<metadata>email</metadata>")).json()
    assert body["successful"] == 0 and body["failed"] == 1
    assert body["errors"][0]["errors"][0].startswith("metadata")


def test_xml_wrong_root_element_400(client):
    """A file with other element names used to return 200 with total 0."""
    r = upload(client, "t.xml", b"<records><record><subject>x</subject></record></records>")
    assert r.status_code == 400
    assert "<tickets>" in r.json()["detail"] and "<records>" in r.json()["detail"]


def test_xml_unknown_child_reported_as_failed_record(client):
    body = upload(client, "t.xml", b"<tickets><tikcet/></tickets>").json()
    assert body["total"] == 1 and body["failed"] == 1
    assert "<tikcet>" in body["errors"][0]["errors"][0]


def test_xml_empty_tickets_list_is_valid(client):
    assert upload(client, "t.xml", b"<tickets/>").json()["total"] == 0
