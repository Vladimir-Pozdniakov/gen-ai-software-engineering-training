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

## Viewing the stored entries

On the author's machine the claude-mem web viewer runs at <http://localhost:37701/> (the port can differ per install; other documentation mentions 37777). Open it to browse and search the observations and take the `memory_entries.png` screenshot.

## Verify recall in a new session

Start a fresh Claude Code session in this repo and ask, for example, "What stack and constraints are we using for homework 2?". The agent should answer from memory search without re-pasting the context.

## Evidence still to capture (by the author, on their machine)

Screenshots in `docs/screenshots/`: `memory_plugin_active.png`, `memory_entries.png`, `memory_recall_new_session.png`. These could not be produced from the cloud session that built the code, because the plugin runs in the author's own Claude Code.
