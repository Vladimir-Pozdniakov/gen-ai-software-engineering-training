# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Repository nature

This is a homework-submission template for the "GenAI and Agentic AI for Software Engineering" course. It currently contains **no application code, build system, linter, or tests** — only assignment briefs (`homework-N/TASKS.md`) and empty scaffolding (`src/`, `docs/screenshots/`, `demo/` hold only `.gitkeep`). Student work is meant to be added inside each `homework-N/` directory. Check each `TASKS.md` for the authoritative requirements before building anything.

Submission flow (from the root `README.md`): one branch per assignment (e.g. `homework-1-submission`), then a pull request. Each homework should have its own `README.md` documenting AI usage, plus screenshots under `docs/screenshots/`.

## Assignments at a glance

- **homework-1** — Minimal banking transactions REST API (Node.js, Python, or other). `HOWTORUN.md` is a stub to fill in.
- **homework-2** — Customer support ticket system: multi-format import (CSV/JSON/XML), auto-categorization/priority, web front-end; requires >85% test coverage and multi-level docs.
- **homework-3** — Documents only (no implementation): layered specification package (`specification-TEMPLATE-example.md` is the template), agent rules, README.
- **homework-4** — 4-agent pipeline (Bug Research Verifier, Bug Fixer, Security Verifier, Unit Test Generator). Must run via a **single command** that starts agents in order and loads their skills; each `*.agent.md` must declare an explicit model in frontmatter, justified in the README.
- **homework-5** — Configure MCP servers (GitHub, Filesystem, Jira or Notion) plus a custom FastMCP server; screenshots of MCP calls required.
- **homework-6** — Capstone: transaction processing pipeline (validation, fraud detection, settlement) built with four workflow agents (spec, code, tests, docs) plus skills/hooks/MCP integrations; language-agnostic. `sample-transactions.json` is the provided input fixture (string `amount`, ISO `timestamp`, `source_account`/`destination_account`, `transaction_type`, `metadata`).

## Other files

- `recommended-agents-skills-pipelines.md` — research notes on Claude Code agents/skills/plugins; reference only.
- `.gitignore` already covers node_modules, venvs, `__pycache__`, build/dist/target output.
