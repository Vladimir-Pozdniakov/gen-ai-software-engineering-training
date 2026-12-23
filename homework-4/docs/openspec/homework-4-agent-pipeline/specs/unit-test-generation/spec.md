# Spec Delta

## Purpose

Defines how the Unit Test Generator writes FIRST-compliant tests for changed code only, runs them, and reports the result.

## ADDED Requirements

### Requirement: FIRST skill
A skill file `skills/unit-tests-FIRST.md` SHALL define Fast, Independent, Repeatable, Self-validating and Timely. The Generator SHALL follow it.

#### Scenario: Skill content
- **WHEN** a reader opens the skill
- **THEN** it defines each of the five principles with a checkable rule

#### Scenario: Generator reports compliance
- **WHEN** the Generator writes `test-report.md`
- **THEN** the report shows a PASS or FAIL line for each FIRST principle

### Requirement: Tests for changed code only
The Generator SHALL read `fix-summary.md` and the changed files. The Generator SHALL write tests for new or changed code only.

#### Scenario: Test targets
- **WHEN** the Generator writes a test
- **THEN** the test calls code that `fix-summary.md` lists as changed

#### Scenario: Unchanged code
- **WHEN** a function is not in the changed files list
- **THEN** the Generator writes no new test for it

### Requirement: Project framework
The Generator SHALL use the test framework of the project and SHALL write test files in `tests/`.

#### Scenario: Framework
- **WHEN** the Generator creates a test file
- **THEN** the file uses `node:test` and runs with `npm test`

### Requirement: Run and record
The Generator SHALL run the tests and SHALL write `test-report.md` with the test command, the pass and fail counts, the test files, and the FIRST check.

#### Scenario: Tests pass
- **WHEN** all tests pass
- **THEN** the report shows the counts and the list of test files

#### Scenario: A test fails
- **WHEN** a generated test fails
- **THEN** the report shows the failure output
- **AND** the report does not state that the tests pass

### Requirement: Source files unchanged
The Generator SHALL NOT change files in `src/`.

#### Scenario: Source unchanged
- **WHEN** the Generator finishes
- **THEN** the files in `src/` are the same as before it started
