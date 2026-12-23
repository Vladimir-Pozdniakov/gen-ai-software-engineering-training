# Spec Delta

## Purpose

Defines how the Security Verifier reviews only the changed code for security problems and reports them with severity, location and remediation, without editing code.

## ADDED Requirements

### Requirement: Review changed code
The Security Verifier SHALL read `fix-summary.md` and the files it lists. The Verifier SHALL review those files for the security categories below.

#### Scenario: Categories reviewed
- **WHEN** the Verifier reviews a file
- **THEN** it checks injection, hardcoded secrets, insecure comparisons, missing input validation, unsafe dependencies, and XSS or CSRF where relevant

#### Scenario: Scope limit
- **WHEN** a file is not in the changed files list
- **THEN** the Verifier does not report findings for it

### Requirement: Rated findings
Each finding SHALL have a severity of CRITICAL, HIGH, MEDIUM, LOW or INFO. Each finding SHALL have a `file:line` reference and a remediation.

#### Scenario: Complete finding
- **WHEN** the report lists a finding
- **THEN** the finding shows severity, `file:line`, description and remediation

#### Scenario: Clean result
- **WHEN** the Verifier finds no problem
- **THEN** the report states that no finding was made and lists the categories checked

### Requirement: Report only
The Security Verifier SHALL write `security-report.md` in the bug folder. The Verifier MUST NOT edit any other file.

#### Scenario: Files unchanged
- **WHEN** the Verifier finishes
- **THEN** the only new or changed file is `security-report.md`
