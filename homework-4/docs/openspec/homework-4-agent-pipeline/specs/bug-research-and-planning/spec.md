# Spec Delta

## Purpose

Defines how the Researcher finds a root cause from a symptom ticket, and how the Planner turns verified research into a plan the Fixer can follow.

## ADDED Requirements

### Requirement: Research from symptoms only
The Researcher SHALL read `bug-context.md` and search the application code to find the root cause. The Researcher SHALL write `research/codebase-research.md` in the bug folder.

#### Scenario: Research file content
- **WHEN** the Researcher finishes
- **THEN** `research/codebase-research.md` lists each claim with a `file:line` reference and a code snippet
- **AND** the file names the root cause and the affected files

#### Scenario: No cause in the ticket
- **WHEN** the Researcher reads `bug-context.md`
- **THEN** the ticket gives symptoms and reproduction steps only
- **AND** the Researcher finds the file and line by its own search

### Requirement: Plan from verified research
The Planner SHALL read `research/verified-research.md` and write `implementation-plan.md` in the bug folder.

#### Scenario: Plan content
- **WHEN** the Planner finishes
- **THEN** `implementation-plan.md` lists each file to change
- **AND** for each change it gives the location, the code before, and the code after
- **AND** it gives the exact test command

#### Scenario: Low-quality research
- **WHEN** the Research Quality level in `verified-research.md` is below the minimum level the skill defines
- **THEN** the Planner writes no plan
- **AND** the Planner reports the reason
