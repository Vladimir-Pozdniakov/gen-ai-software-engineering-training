"""Regression tests: unparseable import files used to return 500 instead of 400."""
import pytest

from tests.conftest import upload

CSV_HEADER = b"customer_id,customer_email,customer_name,subject,description"


def _xml(encoding):
    return f'<?xml version="1.0" encoding="{encoding}"?><tickets/>'.encode()


@pytest.mark.parametrize(
    "name, content, message",
    [
        pytest.param("a.csv", CSV_HEADER + b"\ra,b,c,d,e\r", "Invalid CSV", id="csv-cr-only"),
        pytest.param("a.csv", CSV_HEADER + b"\na,b,c,d," + b"x" * 140_000, "Invalid CSV", id="csv-huge-field"),
        pytest.param("a.csv", b"x" * 140_000, "Invalid CSV", id="csv-huge-header"),
        pytest.param("a.json", b"[" * 200_000, "Invalid JSON", id="json-deep-nesting"),
        pytest.param("a.json", b"[" + b"9" * 5000 + b"]", "Invalid JSON", id="json-huge-integer"),
        pytest.param("a.xml", _xml("bogus"), "Invalid XML", id="xml-unknown-encoding"),
        pytest.param("a.xml", _xml("shift_jis"), "Invalid XML", id="xml-multibyte-encoding"),
        pytest.param("a.xml", _xml("rot13"), "Invalid XML", id="xml-non-text-encoding"),
        pytest.param("a.xml", _xml("idna"), "Invalid XML", id="xml-failing-codec"),
    ],
)
def test_unparseable_file_returns_400(client, name, content, message):
    r = upload(client, name, content)
    assert r.status_code == 400
    assert r.json()["detail"].startswith(message)
    assert client.get("/tickets").json() == []
