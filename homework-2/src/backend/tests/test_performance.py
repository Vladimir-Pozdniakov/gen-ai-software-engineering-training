"""Benchmarks with generous thresholds (5). Timings are asserted, not just measured."""
import time

from app.classifier import classify
from tests.conftest import upload


def timed(fn):
    start = time.perf_counter()
    result = fn()
    return result, time.perf_counter() - start


def test_import_50_csv_tickets_under_3s(client, fixture_bytes):
    _, secs = timed(lambda: upload(client, "s.csv", fixture_bytes("sample_tickets.csv")))
    assert secs < 3


def test_import_with_classification_under_5s(client, fixture_bytes):
    _, secs = timed(lambda: upload(client, "s.xml", fixture_bytes("sample_tickets.xml"), auto_classify=True))
    assert secs < 5


def test_classify_1000_tickets_under_2s():
    _, secs = timed(lambda: [classify("Login", "password reset 2fa critical") for _ in range(1000)])
    assert secs < 2


def test_create_200_tickets_under_10s(client, valid_payload):
    def run():
        for _ in range(200):
            assert client.post("/tickets", json=valid_payload).status_code == 201
    _, secs = timed(run)
    assert secs < 10


def test_list_and_filter_with_500_tickets_under_2s(client, valid_payload):
    from app.main import store
    from app.models import Ticket
    for i in range(500):
        store.add(Ticket(**{**valid_payload, "customer_id": f"C{i}"}))
    _, secs = timed(lambda: [client.get("/tickets", params={"priority": "medium"}) for _ in range(5)])
    assert secs < 2
