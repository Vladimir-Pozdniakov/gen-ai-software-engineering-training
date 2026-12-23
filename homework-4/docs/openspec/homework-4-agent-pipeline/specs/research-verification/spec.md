# Spec Delta

## Purpose

Defines how the Research Verifier fact-checks the Researcher output and rates research quality with a skill, so the Planner can trust the result.

## ADDED Requirements

### Requirement: Verify every reference
The Research Verifier SHALL read `research/codebase-research.md` and check each `file:line` reference against the real source. The Verifier SHALL check that each snippet matches the source.

#### Scenario: Reference matches
- **WHEN** a reference points to a line whose content equals the snippet
- **THEN** the Verifier lists the claim under Verified Claims

#### Scenario: Reference does not match
- **WHEN** a line is wrong, the file is missing, or the snippet differs from the source
- **THEN** the Verifier lists it under Discrepancies Found
- **AND** the entry gives the claimed value and the real value

### Requirement: Quality skill defines the levels
A skill file `skills/research-quality-measurement.md` SHALL define the research quality levels and their labels. It SHALL define the rule that maps verification results to a level.

#### Scenario: Skill content
- **WHEN** a reader opens the skill
- **THEN** it shows each level, its label, and the condition for it
- **AND** it shows the minimum level that allows planning

#### Scenario: Verifier uses the skill
- **WHEN** the Verifier writes the result file
- **THEN** the Research Quality value is one of the labels from the skill

### Requirement: Result file format
The Verifier SHALL write `research/verified-research.md` with these sections in this order: Verification Summary, Verified Claims, Discrepancies Found, Research Quality Assessment, References.

#### Scenario: Summary section
- **WHEN** the file is written
- **THEN** the Verification Summary shows PASS or FAIL and the Research Quality label

#### Scenario: Assessment section
- **WHEN** the file is written
- **THEN** the Research Quality Assessment shows the level and the reasoning

#### Scenario: No discrepancies
- **WHEN** every reference matches
- **THEN** the Discrepancies Found section states that none were found

### Requirement: Verifier does not edit code
The Verifier SHALL NOT change any file other than `research/verified-research.md`.

#### Scenario: Source unchanged
- **WHEN** the Verifier finishes
- **THEN** the files in `src/` and `tests/` are unchanged
