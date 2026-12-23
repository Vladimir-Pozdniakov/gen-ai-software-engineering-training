# Design

## Context

The homework folder `homework-4/` holds only `TASKS.md`. The brief names a `*.agent.md` format with a `model` field. The local `claude` CLI supports `-p`, `--model`, `--effort`, `--append-system-prompt` and tool limits. Node 22 is installed. See `proposal.md` for the motivation.

## Goals / Non-Goals

**Goals:**
- One command runs the full pipeline for all bugs.
- The agent files are the only place that defines model, effort and role.
- The run is repeatable: the same before state gives the same artifact structure.
- The result is easy to show in screenshots.

**Non-Goals:**
- No agent framework or npm dependency.
- No web UI.
- No claim that the model output is identical on each run.

## Decisions

### 1. Node runner calls the `claude` CLI per agent
`scripts/run-pipeline.mjs` parses the frontmatter of `agents/*.agent.md`. It starts `claude -p` with `--model`, `--effort` and the agent body as system prompt. It appends the skill text with `--append-system-prompt`.
- Alternative: a bash script. Rejected. Frontmatter parsing and the parallel step are clumsy.
- Alternative: the Agent SDK. Rejected. It adds a dependency and hides the model and effort in code.

### 2. Frontmatter is the contract
Each agent file declares `name`, `description`, `model`, `effort`, `tools` and `skills`. The runner reads `skills` and loads each file. The README table is generated from the same data, so documentation and behavior cannot drift.

### 3. Models and effort

| Agent | Model | Effort |
|---|---|---|
| bug-researcher | claude-sonnet-5-5 | medium |
| research-verifier | claude-opus-5-5 | high |
| bug-planner | claude-sonnet-5-5 | medium |
| bug-fixer | claude-sonnet-5-5 | low |
| security-verifier | claude-opus-5-5 | high |
| unit-test-generator | claude-haiku-5-5 | low |

The strong model checks the work of the cheaper model. The Verifier is the safety net for the Researcher.

### 4. Gate by a result line
Each gating artifact has a line `Result: PASS` or `Result: FAIL`. The runner reads it. The Verifier writes it in the Verification Summary. The Fixer writes it as Overall Status. The runner does not parse free text.

### 5. Sequential bugs, parallel review
Bugs 001 and 002 edit the same file. So bugs run one after another. Security and Test run in parallel inside one bug because they write different files. A later bug researches the code that already holds earlier fixes.

### 6. Tool limits plus a post-run guard
Each agent gets tool limits from its `tools` field. After each agent, the runner compares `git status` with the allowed paths of that agent. Any write outside them fails the step. This protects the "report only" rule even if the tool limit has a gap.

### 7. Artifact layout
All artifacts of one bug stay in `context/bugs/00N/`. The ticket is the only input that exists before the run. No answer key exists. The proof of a correct root cause is a baseline test that fails before the fix and passes after it.

### 8. Before and after state
The before state is a git tag `homework-4-before`. The runner does not reset the app. The README shows how to restore the before state with `git stash` or a fresh checkout.

### 9. Research quality levels
The skill defines four levels: VERIFIED, MOSTLY_VERIFIED, PARTIAL, UNRELIABLE. The rule uses the share of correct references and whether the root cause claim is correct. Planning needs at least MOSTLY_VERIFIED.

### 10. Screenshots from real output
The runner writes a log per run. A small script renders the log and the artifacts as an HTML page. The browser tools capture it into `docs/screenshots/`. The pages come from real files, not mock data.

## Risks / Trade-offs

- [Model output varies between runs] → The runner gates on result lines. The README states that artifacts are one real run.
- [The Researcher may copy a wrong fact] → The Verifier checks each reference. A FAIL stops the bug.
- [A full run takes time and costs tokens] → `-- <id>` runs one bug. Low effort is set for routine agents.
- [The Fixer breaks a later bug] → Bugs run in order. Each Fixer runs the full test suite.
- [Tool limits may not hold in every CLI version] → The post-run `git status` guard checks the paths.
- [The Haiku test agent writes weak tests] → The FIRST check in the report and the pass count give a visible signal. The FIRST skill requires one failing-before check where possible.
