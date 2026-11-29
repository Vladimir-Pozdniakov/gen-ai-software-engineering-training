# Memory plugin setup (Task 7)

**Plugin:** [claude-mem](https://github.com/thedotmack/claude-mem) for Claude Code. As requested, its install and data live **outside this repo** (user-level), so no machine-local paths or databases are committed. This file documents how to reproduce the setup.

## Install

```
/plugin marketplace add thedotmack/claude-mem
/plugin install claude-mem
```
(or `npx claude-mem install`). Restart Claude Code and confirm the plugin shows as enabled in `/plugin`.

## What to store (≥5 durable entries for this homework)

1. Stack: FastAPI backend, Vue 3 + Vite front-end, pytest/pytest-cov, Vitest
2. Ticket model constraints (subject 1–200, description 10–2000, enums) and endpoint map
3. Classification rules (urgent > high > low > medium keywords; confidence heuristic)
4. Constraint: all packages inside `homework-2/` and gitignored (`.venv`, `node_modules`)
5. Run/test commands (see HOWTORUN.md) and import design decisions (partial success, normalized records)
6. Pitfall: tests package imports use `from tests.conftest import upload`

## When memory was used

The first version of the code was built in a cloud session that did not have the plugin. claude-mem was used afterwards, in local Claude Code sessions for codebase review, follow-up questions and bug fixing.

## Viewing the stored entries

claude-mem serves a local web viewer; the port can differ per install (for example <http://localhost:37701/>). Open it to browse and search the observations.

## Verify recall in a new session

Start a fresh Claude Code session in this repo and ask, for example, "What stack does homework 2 use?". The agent should answer from memory without re-pasting the context.

## Evidence

| What it shows | Screenshot |
|---|---|
| Plugin installed and enabled | [memory_plugin_active-1.png](screenshots/memory_plugin_active-1.png), [memory_plugin_active-2.png](screenshots/memory_plugin_active-2.png) |
| Stored entries | [memory_entries.png](screenshots/memory_entries.png) |
| Recall in a new session | [memory_recall_new_session.png](screenshots/memory_recall_new_session.png) |
