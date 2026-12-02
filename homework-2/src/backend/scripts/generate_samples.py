"""Generate deterministic sample + invalid data files.

Usage: python scripts/generate_samples.py <output_dir>
"""
import csv
import json
import random
import sys
import xml.etree.ElementTree as ET
from pathlib import Path

random.seed(42)

TEMPLATES = [
    ("account_access", "Cannot log in to my account", "I can't access my account since the password reset. The 2FA code never arrives and I am locked out."),
    ("account_access", "Password reset email not received", "I requested a password reset three times but no email arrived. Please help me sign in again."),
    ("technical_issue", "App crashes on startup", "The application crashes with an error right after the splash screen. It happens on every launch."),
    ("technical_issue", "Dashboard is very slow", "Loading the dashboard takes over a minute and sometimes fails with a timeout error message."),
    ("billing_question", "Question about my invoice", "I was charged twice on my credit card this month. Could you check the invoice and refund the duplicate payment?"),
    ("billing_question", "Update subscription billing details", "I need to change the credit card on my subscription before the next billing date."),
    ("feature_request", "Please add dark mode", "A dark mode would be nice for night usage. This is just a suggestion for a future enhancement."),
    ("feature_request", "Feature request: export to PDF", "Could you add an export to PDF option for reports? It would improve our weekly workflow a lot."),
    ("bug_report", "Bug: wrong total in cart", "Steps to reproduce: add two items, apply coupon. Expected total 90 but actual total shows 100. Defect in discount logic."),
    ("bug_report", "Bug: avatar upload fails", "Steps to reproduce: open profile, upload PNG over 2MB. Expected a preview, actual: nothing happens. Regression since last release."),
    ("other", "General question about plans", "I would like to know more about the different plans your company offers for teams."),
    ("technical_issue", "Production down - critical outage", "Our production system is down and this is critical. We see a 500 error on every API call, security team is alerted."),
    ("technical_issue", "Important: blocking issue with sync", "This is an important and blocking error for our team, please fix asap. Sync fails with an exception."),
    ("other", "Minor cosmetic typo on homepage", "There is a minor cosmetic typo in the footer of the homepage, nothing urgent at all."),
]
SOURCES = ["web_form", "email", "api", "chat", "phone"]
DEVICES = ["desktop", "mobile", "tablet"]
BROWSERS = ["Chrome", "Firefox", "Safari", "Edge"]
STATUSES = ["new", "in_progress", "waiting_customer", "resolved", "closed"]


def make(i: int) -> dict:
    cat, subj, desc = TEMPLATES[i % len(TEMPLATES)]
    return {
        "customer_id": f"CUST-{1000 + i}",
        "customer_email": f"customer{i}@example.com",
        "customer_name": f"Customer {i}",
        "subject": f"{subj} #{i}",
        "description": desc,
        "category": cat,
        "priority": random.choice(["urgent", "high", "medium", "low"]),
        "status": random.choice(STATUSES),
        "assigned_to": random.choice(["", "agent.smith", "agent.jones"]),
        "tags": random.sample(["vip", "web", "mobile", "followup", "billing", "login"], 2),
        "source": random.choice(SOURCES),
        "browser": random.choice(BROWSERS),
        "device_type": random.choice(DEVICES),
    }


def write_csv(path, rows):
    cols = ["customer_id", "customer_email", "customer_name", "subject", "description",
            "category", "priority", "status", "assigned_to", "tags", "source", "browser", "device_type"]
    with open(path, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
        w.writeheader()
        for r in rows:
            w.writerow({**r, "tags": ",".join(r["tags"]) if isinstance(r["tags"], list) else r["tags"]})


def nested(r):
    d = {k: v for k, v in r.items() if k not in ("source", "browser", "device_type")}
    d["metadata"] = {k: r[k] for k in ("source", "browser", "device_type")}
    if not d["assigned_to"]:
        d["assigned_to"] = None
    return d


def write_json(path, rows):
    Path(path).write_text(json.dumps([nested(r) for r in rows], indent=2), encoding="utf-8")


def write_xml(path, rows):
    root = ET.Element("tickets")
    for r in rows:
        t = ET.SubElement(root, "ticket")
        for k, v in nested(r).items():
            if k == "tags":
                tg = ET.SubElement(t, "tags")
                for tag in v:
                    ET.SubElement(tg, "tag").text = tag
            elif k == "metadata":
                m = ET.SubElement(t, "metadata")
                for mk, mv in v.items():
                    ET.SubElement(m, mk).text = mv
            elif v is not None:
                ET.SubElement(t, k).text = str(v)
    ET.indent(root)
    ET.ElementTree(root).write(path, encoding="utf-8", xml_declaration=True)


def main(out: Path):
    out.mkdir(parents=True, exist_ok=True)
    write_csv(out / "sample_tickets.csv", [make(i) for i in range(50)])
    write_json(out / "sample_tickets.json", [make(i) for i in range(50, 70)])
    write_xml(out / "sample_tickets.xml", [make(i) for i in range(70, 100)])

    # Invalid / negative-test files
    (out / "invalid_malformed.json").write_text('[{"subject": "oops",', encoding="utf-8")
    (out / "invalid_malformed.xml").write_text("<tickets><ticket><subject>x</tickets>", encoding="utf-8")
    (out / "invalid_empty.csv").write_text("", encoding="utf-8")
    bad = [make(1), make(2), make(3)]
    bad[0]["customer_email"] = "not-an-email"
    bad[1]["description"] = "short"
    bad[2]["category"] = "nonsense"
    write_csv(out / "invalid_records.csv", bad)
    write_json(out / "invalid_records.json", bad)
    write_xml(out / "invalid_records.xml", bad)
    (out / "invalid_format.txt").write_text("this is not a supported format", encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
