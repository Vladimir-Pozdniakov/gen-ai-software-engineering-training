"""Parsers for CSV / JSON / XML bulk import. Each returns a list of raw record dicts."""
import csv
import io
import json
import xml.etree.ElementTree as ET
from typing import Any, Dict, List


class ImportFormatError(ValueError):
    """Raised when a file cannot be parsed at all."""


META_KEYS = ("source", "browser", "device_type")


def _normalize_flat(row: Dict[str, Any]) -> Dict[str, Any]:
    """Fold flat metadata columns / tags string into the nested ticket shape."""
    rec = {k: v for k, v in row.items() if k not in META_KEYS and not k.startswith("metadata.")}
    raw_meta = rec.pop("metadata", None)
    if raw_meta is not None and not isinstance(raw_meta, dict):
        # Keep the bad value so validation reports it for this record only.
        rec["metadata"] = raw_meta
        raw_meta = None
    meta = dict(raw_meta or {})
    for k in META_KEYS:
        if row.get(k) not in (None, ""):
            meta[k] = row[k]
        if row.get(f"metadata.{k}") not in (None, ""):
            meta[k] = row[f"metadata.{k}"]
    if meta:
        rec["metadata"] = meta
    tags = rec.get("tags")
    if isinstance(tags, str):
        rec["tags"] = [t.strip() for t in tags.replace(";", ",").split(",") if t.strip()]
    # Drop empty-string optional values so defaults apply
    return {k: v for k, v in rec.items() if v != ""}


def parse_csv(content: bytes) -> List[Dict[str, Any]]:
    try:
        text = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise ImportFormatError(f"CSV is not valid UTF-8: {exc}") from exc
    try:
        reader = csv.DictReader(io.StringIO(text))
        if not reader.fieldnames:
            raise ImportFormatError("CSV file is empty or has no header row")
        rows = []
        for row in reader:
            if None in row:  # more cells than headers: values are truncated or shifted
                rows.append({"__invalid__": "row has more cells than the header; quote values that contain commas"})
                continue
            rows.append(_normalize_flat({k: (v if v is not None else "") for k, v in row.items()}))
    except csv.Error as exc:
        raise ImportFormatError(f"Invalid CSV: {exc}") from exc
    return rows


def parse_json(content: bytes) -> List[Dict[str, Any]]:
    try:
        data = json.loads(content.decode("utf-8-sig"))
    except (ValueError, RecursionError) as exc:  # bad syntax/encoding, huge number, deep nesting
        raise ImportFormatError(f"Invalid JSON: {exc}") from exc
    if isinstance(data, dict):
        data = data.get("tickets", [data] if "subject" in data else None)
    if not isinstance(data, list):
        raise ImportFormatError("JSON must be an array of tickets or an object with a 'tickets' array")
    return [_normalize_flat(r) if isinstance(r, dict) else {"__invalid__": "record must be an object"} for r in data]


def _xml_record(el: ET.Element) -> Dict[str, Any]:
    rec: Dict[str, Any] = {}
    for child in el:
        if child.tag == "tags":
            if len(child):
                rec["tags"] = [t.text.strip() for t in child if t.text and t.text.strip()]
            else:  # plain text, e.g. <tags>vip,web</tags>: split like a CSV cell
                rec["tags"] = (child.text or "").strip()
        elif child.tag == "metadata":
            if len(child):
                rec["metadata"] = {m.tag: (m.text or "").strip() for m in child if (m.text or "").strip()}
            else:  # plain text is kept so validation reports it
                rec["metadata"] = (child.text or "").strip()
        else:
            rec[child.tag] = (child.text or "").strip()
    return _normalize_flat(rec)


def parse_xml(content: bytes) -> List[Dict[str, Any]]:
    try:
        root = ET.fromstring(content)
    except (ET.ParseError, LookupError, ValueError) as exc:  # LookupError/ValueError: bad encoding
        raise ImportFormatError(f"Invalid XML: {exc}") from exc
    if root.tag not in ("tickets", "ticket"):
        raise ImportFormatError(f"Invalid XML: expected a <tickets> root element, found <{root.tag}>")
    elements = [root] if root.tag == "ticket" else list(root)
    return [
        _xml_record(e) if e.tag == "ticket" else {"__invalid__": f"expected a <ticket> element, found <{e.tag}>"}
        for e in elements
    ]


PARSERS = {"csv": parse_csv, "json": parse_json, "xml": parse_xml}


def detect_format(filename: str, content_type: str = "") -> str:
    name = (filename or "").lower()
    for ext in PARSERS:
        if name.endswith("." + ext):
            return ext
    for ext in PARSERS:
        if ext in (content_type or "").lower():
            return ext
    raise ImportFormatError("Unsupported file type; use .csv, .json or .xml")
