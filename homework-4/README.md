# Homework 4: 4-Agent Bug-Fix Pipeline

> **Author**: Volodymyr Pozdniakov
> **AI tools used**: Claude Code (Claude CLI) with Claude Sonnet 5.5, Claude Opus 5.5 and Claude Haiku 5.5. OpenSpec was used to plan the work.

## Overview

This project holds a small orders API with four hidden defects and a pipeline of agents that finds, fixes, secures and tests them.
One command runs the full pipeline: `npm run pipeline`.
The pipeline needs no manual step between the agents.

The four graded agents are:

- Bug Research Verifier
- Bug Fixer
- Security Verifier
- Unit Test Generator

Two supporting agents complete the run order from `TASKS.md`:

- Bug Researcher
- Bug Planner

## Pipeline

```mermaid
flowchart LR
  R["Bug Researcher"] --> V["Research Verifier"]
  V -->|"Result: PASS"| P["Bug Planner"]
  P --> F["Bug Fixer"]
  F -->|"Result: PASS"| S["Security Verifier"]
  F -->|"Result: PASS"| T["Unit Test Generator"]
```

- The runner processes the bugs one after another: 001, 002, 003, 004.
- For each bug, the agents run in the order shown above.
- The Security Verifier and the Unit Test Generator run at the same time. They write different files.
- The runner stops a bug when a step fails. It also stops the whole run and skips the later bugs.

## The application

The app is a Node.js 22 orders API. It has no npm dependencies.

| Defect | Type | Symptom ticket |
|---|---|---|
| 001 | Bug: page 1 skips the first order | `context/bugs/001/bug-context.md` |
| 002 | Bug: a discount reduces the total twice | `context/bugs/002/bug-context.md` |
| 003 | Security: hardcoded API key and a timing-unsafe key check | `context/bugs/003/bug-context.md` |
| 004 | Security: path traversal in the export route | `context/bugs/004/bug-context.md` |

Each ticket gives symptoms and reproduction steps only. No ticket names the file or line of the cause.
The agents must find the cause by their own search.

The before state is the git tag `homework-4-before`.
In that state `npm test` fails on bugs 001 and 002.

## Models and effort

Each agent declares `model` and `effort` in the frontmatter of its `agents/*.agent.md` file.
The runner reads these values and passes them to the Claude CLI. The README table is the same data.

| Agent | Model | Effort | Reason |
|---|---|---|---|
| bug-researcher | claude-sonnet-5-5 | medium | The task needs code search, but a later agent checks the result. |
| research-verifier | claude-opus-5-5 | high | It is the safety net for the Researcher. It must find wrong references. |
| bug-planner | claude-sonnet-5-5 | medium | It turns verified facts into before and after code. |
| bug-fixer | claude-sonnet-5-5 | low | It applies a plan that is already exact. The task is routine. |
| security-verifier | claude-opus-5-5 | high | A missed vulnerability costs more than extra model time. |
| unit-test-generator | claude-haiku-5-5 | low | Test scaffolding is routine and the FIRST check shows weak tests. |

The rule is simple: a strong model checks the work, and a fast model does the routine work.

## Skills

| Skill | Used by | Content |
|---|---|---|
| `skills/research-quality-measurement.md` | research-verifier, bug-planner | Four quality levels, the mapping rule and the planning minimum |
| `skills/unit-tests-FIRST.md` | unit-test-generator | A checkable rule for each FIRST principle |

The runner adds the text of each skill to the agent prompt. The agent does not search for the skill file.

## How the runner works

- `scripts/run-pipeline.mjs` is the command line. `scripts/pipeline-lib.mjs` holds the logic.
- It reads the frontmatter of each agent file and starts `claude -p` with the model, effort, tools and prompt of that agent.
- Each agent gets only the tools its role needs. Path-limited rules use `Edit(path)`. The Claude CLI applies these rules to all file writes.
- The Security Verifier can write only `security-report.md`.
- The runner gates on a `Result: PASS` or `Result: FAIL` line in `verified-research.md` and `fix-summary.md`.
- After each step the runner compares the files of the project before and after. A write outside the allowed paths fails the step.
- The runner writes a log in `logs/`. A copy of the real run is in `docs/pipeline-run.txt`.

## Results of the real run

All 24 agent steps passed (4 bugs, 6 agents). After the run, `npm test` passes 53 of 53 tests.

| Bug | Verifier result | Research quality | Fix status | Generated tests |
|---|---|---|---|---|
| 001 | PASS | VERIFIED | PASS | `tests/bug-001.test.js` |
| 002 | PASS | VERIFIED | PASS | `tests/bug-002.test.js` |
| 003 | PASS | VERIFIED | PASS | `tests/bug-003.test.js` |
| 004 | PASS | VERIFIED | PASS | `tests/bug-004.test.js` |

All artifacts of one bug are in `context/bugs/00N/`:
`research/codebase-research.md`, `research/verified-research.md`, `implementation-plan.md`, `fix-summary.md`, `security-report.md` and `test-report.md`.

### Discrepancies that the Verifier found

- Bugs 001, 002 and 004: none found.
- Bug 003: two wording discrepancies. The research put the `===` comparison on line 3, but it is on line 7. The research said "nothing reads the environment", but other code reads `PORT` and `EXPORT_DIR`. The Verifier judged both as no effect on the score.

### What I learned from the first runs

- The Claude CLI accepts path-limited rules only as `Edit(path)`. A `Write(path)` rule was rejected, and the Researcher could not write its file. I fixed the agent files.
- In the first full run, the Test Generator reported that Bash was denied and ran no tests. The report was honest, but it broke the "tests run and recorded" criterion. I allowed `node --test *`, restored the before state and ran the whole pipeline again. The results here come from that second run.

## Screenshots

The pages come from the real files of the run. `node scripts/render-pages.mjs` builds them in `docs/pages/`.

| Screenshot | Shows |
|---|---|
| `docs/screenshots/1-pipeline-run.jpg` | Pipeline run: status line of each agent |
| `docs/screenshots/2-fixes.jpg` | Fixes: `git diff homework-4-before -- src` |
| `docs/screenshots/3-security-report.jpg` | Security Verifier reports |
| `docs/screenshots/4-unit-tests.jpg` | `npm test` and the generated tests |

## Known limits

- The model output is not the same on each run. The artifacts show one real run.
- The git guard does not see paths that `.gitignore` hides, such as `node_modules/` and `exports/`. The tool limits are the main control.
- The request body of `POST /export` has no size limit. This defect is not seeded. No fix changes that file part, so the agents did not report it as in scope.
- The old API key is still in the git history of the before state. Rotate a real key after you remove it from the code.
- The runner stops the whole run after the first failed bug. Bugs 001 and 002 edit the same file, so a half-fixed bug could break the next one.

## Project structure

```
homework-4/
├── README.md
├── HOWTORUN.md
├── package.json
├── agents/           six *.agent.md files
├── skills/           two skill files
├── scripts/          pipeline runner
├── src/              the orders API (fixed state)
├── tests/            baseline, runner and agent-generated tests
├── context/bugs/     one folder for each bug, with all artifacts
└── docs/             screenshots and run log
```

See `HOWTORUN.md` for the commands.
