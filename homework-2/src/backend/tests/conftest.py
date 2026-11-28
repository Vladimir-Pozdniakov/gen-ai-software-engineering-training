from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.main import app, store

FIXTURES = Path(__file__).parent / "fixtures"


@pytest.fixture(autouse=True)
def clean_store():
    store.clear()
    yield
    store.clear()


@pytest.fixture
def client():
    return TestClient(app)


@pytest.fixture
def valid_payload():
    return {
        "customer_id": "CUST-1",
        "customer_email": "jane@example.com",
        "customer_name": "Jane Doe",
        "subject": "Cannot log in",
        "description": "I can't access my account after the password reset.",
        "metadata": {"source": "web_form", "browser": "Chrome", "device_type": "desktop"},
    }


@pytest.fixture
def fixture_bytes():
    def _read(name: str) -> bytes:
        return (FIXTURES / name).read_bytes()
    return _read


def upload(client, name, content, **params):
    return client.post("/tickets/import", files={"file": (name, content)}, params=params)
