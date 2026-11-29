"""FastAPI application: ticket CRUD, bulk import, auto-classification."""
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, List, Optional

from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from . import importers
from .classifier import classify
from .models import (Category, Classification, Priority, Status, Ticket,
                     TicketCreate, TicketUpdate)
from .store import TicketStore

logging.basicConfig(level=logging.INFO)
decision_log = logging.getLogger("classification")

app = FastAPI(title="Customer Support Ticket API", version="1.0.0")
app.add_middleware(
    CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"]
)
store = TicketStore()


def _error_list(exc: ValidationError) -> List[str]:
    return [f"{'.'.join(str(p) for p in e['loc'])}: {e['msg']}" for e in exc.errors()]


def _apply_classification(ticket: Ticket) -> Classification:
    result = classify(ticket.subject, ticket.description, ticket.id)
    ticket.category = result.category
    ticket.priority = result.priority
    ticket.classification = result
    ticket.classification_confidence = result.confidence
    ticket.updated_at = datetime.now(timezone.utc)
    return result


def _sync_resolved_at(ticket: Ticket) -> None:
    if ticket.status in (Status.resolved, Status.closed):
        ticket.resolved_at = ticket.resolved_at or datetime.now(timezone.utc)
    else:
        ticket.resolved_at = None


@app.post("/tickets", response_model=Ticket, status_code=201)
def create_ticket(payload: TicketCreate, auto_classify: bool = False) -> Ticket:
    ticket = Ticket(**payload.model_dump())
    _sync_resolved_at(ticket)
    if auto_classify:
        _apply_classification(ticket)
    return store.add(ticket)


@app.post("/tickets/import")
async def import_tickets(file: UploadFile = File(...), auto_classify: bool = False) -> Dict[str, Any]:
    content = await file.read()
    try:
        fmt = importers.detect_format(file.filename or "", file.content_type or "")
        records = importers.PARSERS[fmt](content)
    except importers.ImportFormatError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    successes, failures = 0, []
    for index, rec in enumerate(records, start=1):
        try:
            if "__invalid__" in rec:
                raise ValueError(rec["__invalid__"])
            data = TicketCreate(**rec)
            ticket = Ticket(**data.model_dump())
            _sync_resolved_at(ticket)
            if auto_classify:
                _apply_classification(ticket)
            store.add(ticket)
            successes += 1
        except ValidationError as exc:
            failures.append({"record": index, "errors": _error_list(exc)})
        except (ValueError, TypeError) as exc:
            failures.append({"record": index, "errors": [str(exc)]})
    return {
        "format": fmt,
        "total": len(records),
        "successful": successes,
        "failed": len(failures),
        "errors": failures,
    }


@app.get("/tickets", response_model=List[Ticket])
def list_tickets(
    category: Optional[Category] = None,
    priority: Optional[Priority] = None,
    status: Optional[Status] = None,
    assigned_to: Optional[str] = None,
    q: Optional[str] = Query(default=None, description="Search subject/description"),
) -> List[Ticket]:
    tickets = store.list()
    if category:
        tickets = [t for t in tickets if t.category == category]
    if priority:
        tickets = [t for t in tickets if t.priority == priority]
    if status:
        tickets = [t for t in tickets if t.status == status]
    if assigned_to:
        tickets = [t for t in tickets if t.assigned_to == assigned_to]
    if q:
        needle = q.lower()
        tickets = [t for t in tickets if needle in t.subject.lower() or needle in t.description.lower()]
    return sorted(tickets, key=lambda t: t.created_at, reverse=True)


def _get_or_404(ticket_id: str) -> Ticket:
    ticket = store.get(ticket_id)
    if ticket is None:
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_id} not found")
    return ticket


@app.get("/tickets/{ticket_id}", response_model=Ticket)
def get_ticket(ticket_id: str) -> Ticket:
    return _get_or_404(ticket_id)


@app.put("/tickets/{ticket_id}", response_model=Ticket)
def update_ticket(ticket_id: str, payload: TicketUpdate) -> Ticket:
    ticket = _get_or_404(ticket_id)
    changes = payload.model_dump(exclude_unset=True)
    for key in ("category", "priority"):
        old = getattr(ticket, key)
        if key in changes and changes[key] != old:
            decision_log.info("manual override ticket=%s %s: %s -> %s", ticket.id, key, old.value, changes[key].value)
    for key, value in changes.items():
        if key == "metadata":
            # Merge: metadata fields that were not sent keep their current values.
            value = ticket.metadata.model_copy(update=payload.metadata.model_dump(exclude_unset=True))
        setattr(ticket, key, value)
    if "status" in changes:
        _sync_resolved_at(ticket)
    ticket.updated_at = datetime.now(timezone.utc)
    return ticket


@app.delete("/tickets/{ticket_id}", status_code=204)
def delete_ticket(ticket_id: str) -> None:
    if not store.delete(ticket_id):
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_id} not found")


@app.post("/tickets/{ticket_id}/auto-classify", response_model=Classification)
def auto_classify_ticket(ticket_id: str) -> Classification:
    ticket = _get_or_404(ticket_id)
    return _apply_classification(ticket)


# Serve the built front-end (npm run build) when present.
_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if _dist.is_dir():
    app.mount("/", StaticFiles(directory=_dist, html=True), name="frontend")
