"""Keyword-based ticket classification (category + priority)."""
import logging
import re
from typing import Dict, List, Tuple

from .models import Category, Classification, Priority

logger = logging.getLogger("classification")

CATEGORY_KEYWORDS: Dict[Category, List[str]] = {
    Category.account_access: [
        "login", "log in", "password", "2fa", "two-factor", "locked out",
        "can't access", "cannot access", "sign in", "account locked", "reset",
    ],
    Category.billing_question: [
        "payment", "invoice", "refund", "charge", "billing", "subscription",
        "credit card", "receipt",
    ],
    Category.feature_request: [
        "feature request", "enhancement", "suggestion", "would be nice",
        "please add", "could you add", "wish", "improve",
    ],
    Category.bug_report: [
        "steps to reproduce", "reproduce", "expected", "actual", "defect",
        "regression", "bug",
    ],
    Category.technical_issue: [
        "error", "crash", "exception", "not working", "broken", "fails",
        "timeout", "slow", "500",
    ],
}

PRIORITY_KEYWORDS: List[Tuple[Priority, List[str]]] = [
    (Priority.urgent, ["can't access", "cannot access", "critical", "production down", "security"]),
    (Priority.high, ["important", "blocking", "asap"]),
    (Priority.low, ["minor", "cosmetic", "suggestion"]),
]


def _pattern(word: str) -> "re.Pattern[str]":
    """Whole-word match: 'bug' must not match 'debug', '500' must not match '1500'.

    Keywords ending in a letter also accept a simple plural ('bug' -> 'bugs').
    """
    suffix = r"(?:e?s)?" if word[-1].isalpha() else ""
    return re.compile(rf"(?<!\w){re.escape(word)}{suffix}(?!\w)")


def _find(text: str, words: List[str]) -> List[str]:
    return [w for w in words if _pattern(w).search(text)]


def classify(subject: str, description: str, ticket_id: str = "-") -> Classification:
    text = f"{subject} {description}".lower().replace("’", "'")

    best_cat, best_hits = Category.other, []
    for cat, words in CATEGORY_KEYWORDS.items():
        hits = _find(text, words)
        if len(hits) > len(best_hits):
            best_cat, best_hits = cat, hits

    priority, prio_hits = Priority.medium, []
    for prio, words in PRIORITY_KEYWORDS:
        hits = _find(text, words)
        if hits:
            priority, prio_hits = prio, hits
            break

    keywords = best_hits + [h for h in prio_hits if h not in best_hits]
    if best_cat is Category.other:
        confidence = 0.3 if not prio_hits else 0.4
        reasoning = "No category keywords matched; defaulted to 'other'."
    else:
        confidence = min(0.5 + 0.15 * len(best_hits) + (0.1 if prio_hits else 0), 1.0)
        reasoning = f"Category '{best_cat.value}' chosen from keywords: {', '.join(best_hits)}."
    if prio_hits:
        reasoning += f" Priority '{priority.value}' from keywords: {', '.join(prio_hits)}."
    else:
        reasoning += " Priority defaulted to 'medium'."

    result = Classification(
        category=best_cat,
        priority=priority,
        confidence=round(confidence, 2),
        reasoning=reasoning,
        keywords_found=keywords,
    )
    logger.info(
        "classified ticket=%s category=%s priority=%s confidence=%s keywords=%s",
        ticket_id, result.category.value, result.priority.value, result.confidence, keywords,
    )
    return result
