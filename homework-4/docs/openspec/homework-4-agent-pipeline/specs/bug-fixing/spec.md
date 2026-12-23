# Spec Delta

## Purpose

Defines how the Bug Fixer applies an implementation plan exactly, tests after each change, and documents the result.

## ADDED Requirements

### Requirement: Apply the plan as written
The Fixer SHALL read `implementation-plan.md` completely. The Fixer SHALL apply the changes to the files the plan names and SHALL NOT change other files.

#### Scenario: Change matches plan
- **WHEN** the Fixer applies a change
- **THEN** the new code matches the "after" code in the plan

#### Scenario: Plan does not match the code
- **WHEN** the "before" code in the plan is not in the file
- **THEN** the Fixer applies no change to that file
- **AND** the Fixer records the problem and stops

### Requirement: Test after each change
The Fixer SHALL run the test command from the plan after each change. If a test fails, the Fixer SHALL document the failure and stop.

#### Scenario: Tests pass
- **WHEN** the tests pass after a change
- **THEN** the Fixer records the result and goes to the next change

#### Scenario: Tests fail
- **WHEN** a test fails after a change
- **THEN** the Fixer applies no further change
- **AND** the Overall Status in `fix-summary.md` is FAILED

### Requirement: Fix summary
The Fixer SHALL write `fix-summary.md` with these sections: Changes Made, Overall Status, Manual Verification, References.

#### Scenario: Changes Made entry
- **WHEN** the summary is written
- **THEN** each entry gives the file, the location, the code before, the code after, and the test result

#### Scenario: Changed files list
- **WHEN** the summary is written
- **THEN** it lists every changed file with a path
- **AND** the Security Verifier and the Test Generator use this list as their scope

#### Scenario: Manual verification
- **WHEN** the summary is written
- **THEN** Manual Verification gives numbered steps a person can follow to confirm the fix
