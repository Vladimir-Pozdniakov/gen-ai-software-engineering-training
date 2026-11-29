"""Ticket data model and validation."""
from datetime import datetime, timezone
from enum import Enum
from typing import List, Optional
from uuid import uuid4

from pydantic import BaseModel, EmailStr, Field, field_validator


DESCRIPTION_MIN = 10


def _check_description(value: str) -> str:
    """Surrounding whitespace does not count towards the minimum (mirrored in validation.js)."""
    if len(value.strip()) < DESCRIPTION_MIN:
        raise ValueError(f"must be at least {DESCRIPTION_MIN} characters, not counting surrounding spaces")
    return value


class Category(str, Enum):
    account_access = "account_access"
    technical_issue = "technical_issue"
    billing_question = "billing_question"
    feature_request = "feature_request"
    bug_report = "bug_report"
    other = "other"


class Priority(str, Enum):
    urgent = "urgent"
    high = "high"
    medium = "medium"
    low = "low"


class Status(str, Enum):
    new = "new"
    in_progress = "in_progress"
    waiting_customer = "waiting_customer"
    resolved = "resolved"
    closed = "closed"


class Source(str, Enum):
    web_form = "web_form"
    email = "email"
    api = "api"
    chat = "chat"
    phone = "phone"


class DeviceType(str, Enum):
    desktop = "desktop"
    mobile = "mobile"
    tablet = "tablet"


class Metadata(BaseModel):
    source: Optional[Source] = None
    browser: Optional[str] = None
    device_type: Optional[DeviceType] = None


class TicketBase(BaseModel):
    customer_id: str = Field(min_length=1)
    customer_email: EmailStr
    customer_name: str = Field(min_length=1)
    subject: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=DESCRIPTION_MIN, max_length=2000)
    category: Category = Category.other
    priority: Priority = Priority.medium
    status: Status = Status.new
    assigned_to: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    metadata: Metadata = Field(default_factory=Metadata)

    @field_validator("description")
    @classmethod
    def description_has_content(cls, v: str) -> str:
        return _check_description(v)

    @field_validator("customer_id", "customer_name", "subject")
    @classmethod
    def not_blank(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("must not be blank")
        return v


class TicketCreate(TicketBase):
    """Payload for creating a ticket. `auto_classify` is passed as a query flag."""


class TicketUpdate(BaseModel):
    """All fields optional for partial updates (PUT merges onto existing).

    Omitting a field leaves it unchanged. Explicitly sending ``null`` is only
    allowed for ``assigned_to`` (to unassign); every other field is required on
    the ticket, so ``null`` is rejected, and string fields must not be blank.
    """

    customer_id: Optional[str] = Field(default=None, min_length=1)
    customer_email: Optional[EmailStr] = None
    customer_name: Optional[str] = Field(default=None, min_length=1)
    subject: Optional[str] = Field(default=None, min_length=1, max_length=200)
    description: Optional[str] = Field(default=None, min_length=DESCRIPTION_MIN, max_length=2000)
    category: Optional[Category] = None
    priority: Optional[Priority] = None
    status: Optional[Status] = None
    assigned_to: Optional[str] = None
    tags: Optional[List[str]] = None
    metadata: Optional[Metadata] = None


    @field_validator(
        "customer_id", "customer_email", "customer_name", "subject", "description",
        "category", "priority", "status", "tags", "metadata", mode="before",
    )
    @classmethod
    def not_null(cls, v):
        if v is None:
            raise ValueError("must not be null")
        return v

    @field_validator("description")
    @classmethod
    def description_has_content(cls, v: Optional[str]) -> Optional[str]:
        return v if v is None else _check_description(v)

    @field_validator("customer_id", "customer_name", "subject")
    @classmethod
    def not_blank(cls, v: Optional[str]) -> Optional[str]:
        if v is not None and not v.strip():
            raise ValueError("must not be blank")
        return v


class Classification(BaseModel):
    category: Category
    priority: Priority
    confidence: float = Field(ge=0, le=1)
    reasoning: str
    keywords_found: List[str]


class Ticket(TicketBase):
    id: str = Field(default_factory=lambda: str(uuid4()))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: Optional[datetime] = None
    classification_confidence: Optional[float] = None
    classification: Optional[Classification] = None
