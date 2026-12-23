# Proposal

## Why

Homework 4 needs a 4-agent pipeline that finds, fixes, secures and tests bugs in a small app.
One command must run the full pipeline. No manual step is allowed between agents.

## What Changes

- Add a Node.js orders API in `homework-4/src/` with four seeded defects: two bugs and two security issues.
- Add one folder per defect in `homework-4/context/bugs/00N/`. Each folder starts with a `bug-context.md` ticket that holds symptoms only.
- Add six agents in `homework-4/agents/*.agent.md`. Four are graded. Two are supporting.
  - Graded: Research Verifier, Bug Fixer, Security Verifier, Unit Test Generator.
  - Supporting: Bug Researcher, Bug Planner.
- Each agent declares `model` and `effort` in its frontmatter.
- Add two skills: `skills/research-quality-measurement.md` and `skills/unit-tests-FIRST.md`.
- Add a Node runner. `npm run pipeline` runs all bugs one after another. `npm run pipeline -- 002` runs one bug.
- The runner reads the frontmatter, appends the skill text, and starts each agent with the Claude CLI.
- Add `README.md`, `HOWTORUN.md`, and screenshots in `docs/screenshots/`.
- Store all artifacts of one bug in the folder of that bug.

## Capabilities

### New Capabilities
- `pipeline-orchestration`: One command runs the agents in order, loads skills, applies the model and effort of each agent, and runs Security and Test in parallel.
- `bug-research-and-planning`: The Researcher finds the root cause from a symptom ticket. The Planner turns verified research into an implementation plan.
- `research-verification`: The Verifier checks every reference in the research and rates research quality with a skill.
- `bug-fixing`: The Fixer applies the plan, runs tests after each change, and writes a fix summary.
- `security-verification`: The Security Verifier reviews changed code and writes a report only. It never edits code.
- `unit-test-generation`: The Test Generator writes FIRST-compliant tests for changed code only, runs them, and writes a report.
- `sample-orders-app`: A small runnable orders API with four seeded defects, symptom tickets, and a test command.

### Modified Capabilities
<!-- None. The project has no existing specs. -->

## Impact

- New files under `homework-4/` only. No change to other homework folders.
- Runtime: Node.js 22, the `claude` CLI, and `git`. The app has no npm dependencies.
- Each full run makes about 24 model calls (6 agents, 4 bugs).
- Out of scope: a web UI, a real database, CI configuration.
