# Tasks

## 1. Sample app (before state)

- [x] 1.1 Create `homework-4/package.json`, `src/server.js`, `src/orders.js`, `src/auth.js`, `src/export.js` with the four seeded defects. Verify `npm start` serves requests.
- [x] 1.2 Add baseline tests in `tests/` for the working behavior and for the two bugs. Verify `npm test` fails only on bugs 001 and 002.
- [x] 1.3 Write `context/bugs/001..004/bug-context.md` as symptom tickets. Verify no ticket names a root-cause file or line.
- [x] 1.4 Commit the before state and tag it `homework-4-before`. Verify `git tag` shows the tag.

## 2. Skills

- [x] 2.1 Write `skills/research-quality-measurement.md` with levels, labels, the mapping rule and the planning minimum. Verify each level has a checkable condition.
- [x] 2.2 Write `skills/unit-tests-FIRST.md` with a checkable rule for each of the five principles. Verify the file covers F, I, R, S and T.

## 3. Agents

- [x] 3.1 Write `agents/bug-researcher.agent.md` and `agents/bug-planner.agent.md` with model, effort, tools and output paths. Verify the frontmatter keys exist.
- [x] 3.2 Write `agents/research-verifier.agent.md` that names the quality skill and the five required sections. Verify the file matches the `research-verification` spec.
- [x] 3.3 Write `agents/bug-fixer.agent.md` with the process and the `fix-summary.md` format. Verify it requires a changed files list and a result line.
- [x] 3.4 Write `agents/security-verifier.agent.md` as report-only. Verify the tool list has no code write access.
- [x] 3.5 Write `agents/unit-test-generator.agent.md` that names the FIRST skill. Verify it limits writes to `tests/` and the report.

## 4. Runner

- [x] 4.1 Implement frontmatter parsing and agent start in `scripts/run-pipeline.mjs`. Verify a dry run (`--dry-run`) prints each agent with model, effort and skills.
- [x] 4.2 Implement order, result-line gating, parallel Security and Test, and the `git status` guard. Verify a unit test of the runner logic with a fake agent command passes.
- [x] 4.3 Add the `pipeline` script to `package.json` and bug id selection. Verify `npm run pipeline -- 999` fails with a clear error and starts no agent.

## 5. Real run

- [x] 5.1 Run `npm run pipeline` on the before state. Verify each bug folder holds all six artifacts.
- [x] 5.2 Check the fixed app. Verify `npm test` passes and all four defects are fixed.
- [x] 5.3 Record the discrepancies the Verifier found, or note that it found none. Verify the verified-research files agree with the source.

## 6. Documentation and screenshots

- [x] 6.1 Write `README.md` with the overview, author info per the root README, the model and effort table with justification, and the pipeline diagram. Verify every command in it runs.
- [x] 6.2 Write `HOWTORUN.md` with install, run, test and before-state restore steps. Verify a clean checkout follows it without error.
- [x] 6.3 Render the run log and artifacts as pages. Capture screenshots of the pipeline run, the fixes, the security report and the unit tests into `docs/screenshots/`. Verify four image files exist and show real output.

## Workflow follow-up

- Open the pull request on the branch `homework-4-submission` with summary and screenshots.
- Archive the change after the review.
