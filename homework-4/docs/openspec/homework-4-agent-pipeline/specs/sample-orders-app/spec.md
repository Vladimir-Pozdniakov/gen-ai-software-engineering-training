# Spec Delta

## Purpose

Defines a small orders API with seeded defects. The pipeline finds and fixes them. The app shows the before and after state of the pipeline work.

## ADDED Requirements

### Requirement: Runnable app
The app SHALL start with `npm start` and SHALL run its tests with `npm test`. The app MUST NOT need npm dependencies.

#### Scenario: Start
- **WHEN** the user runs `npm start` in `homework-4/`
- **THEN** the HTTP server listens on a configured port

#### Scenario: Test command
- **WHEN** the user runs `npm test`
- **THEN** the tests run and the command exits with a pass or fail code

### Requirement: Order listing with pagination
The API SHALL return orders in pages. Page 1 SHALL start with the first order.

#### Scenario: First page
- **WHEN** a client requests page 1 with page size 2 for 5 orders
- **THEN** the response holds orders 1 and 2

#### Scenario: Seeded defect 001
- **WHEN** the app is in the before state
- **THEN** page 1 skips the first order

### Requirement: Correct order total
The API SHALL calculate the order total as the sum of line prices minus one discount. The total SHALL be correct to the cent.

#### Scenario: Single discount
- **WHEN** an order of 100.00 has a 10 percent discount
- **THEN** the total is 90.00

#### Scenario: Seeded defect 002
- **WHEN** the app is in the before state
- **THEN** the total is wrong for an order with a discount

### Requirement: API key authentication
The API SHALL read the API key from the environment. It SHALL compare keys in constant time. The source code MUST NOT hold a key.

#### Scenario: Valid key
- **WHEN** a request carries the configured key
- **THEN** the API accepts the request

#### Scenario: Invalid key
- **WHEN** a request carries a wrong or missing key
- **THEN** the API answers with status 401

#### Scenario: Seeded defect 003
- **WHEN** the app is in the before state
- **THEN** the source holds a hardcoded key and compares it with a normal string comparison

### Requirement: Safe export
The export function SHALL write files only inside the export directory. It SHALL reject a file name that leaves that directory.

#### Scenario: Valid name
- **WHEN** a client exports with the name `report.json`
- **THEN** the file is written in the export directory

#### Scenario: Path traversal
- **WHEN** a client exports with the name `../secret.txt`
- **THEN** the API answers with status 400
- **AND** no file is written

#### Scenario: Seeded defect 004
- **WHEN** the app is in the before state
- **THEN** the export accepts a name that leaves the export directory

### Requirement: Symptom tickets
The folder `context/bugs/00N/` SHALL hold a `bug-context.md` for each defect. The ticket SHALL give symptoms and reproduction steps. The ticket MUST NOT name the root-cause file or line.

#### Scenario: Ticket content
- **WHEN** a reader opens a ticket
- **THEN** it shows the observed behavior, the expected behavior and the steps to reproduce

#### Scenario: Four tickets
- **WHEN** the repository is in the before state
- **THEN** the folders 001, 002, 003 and 004 exist, each with only a `bug-context.md`

### Requirement: Before and after state
The repository SHALL keep the before state in git history. After the pipeline run, all four defects SHALL be fixed and all tests SHALL pass.

#### Scenario: Before state
- **WHEN** a person checks out the tagged before state and runs `npm test`
- **THEN** at least one baseline test fails for each of the bugs 001 and 002

#### Scenario: After state
- **WHEN** the pipeline completes
- **THEN** `npm test` passes
- **AND** each bug folder holds the full set of artifacts
