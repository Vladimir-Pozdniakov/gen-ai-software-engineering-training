"""Thread-safe in-memory ticket store."""
import threading
from typing import Dict, List, Optional

from .models import Ticket


class TicketStore:
    def __init__(self) -> None:
        self._tickets: Dict[str, Ticket] = {}
        self._lock = threading.RLock()

    def add(self, ticket: Ticket) -> Ticket:
        with self._lock:
            self._tickets[ticket.id] = ticket
        return ticket

    def get(self, ticket_id: str) -> Optional[Ticket]:
        with self._lock:
            return self._tickets.get(ticket_id)

    def list(self) -> List[Ticket]:
        with self._lock:
            return list(self._tickets.values())

    def delete(self, ticket_id: str) -> bool:
        with self._lock:
            return self._tickets.pop(ticket_id, None) is not None

    def clear(self) -> None:
        with self._lock:
            self._tickets.clear()
