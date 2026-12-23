# Spec Delta

## Purpose

Defines how one command starts all pipeline agents in the correct order, with the correct model, effort and skills, and without manual steps.

## ADDED Requirements

### Requirement: Single-command execution
The system SHALL run the complete pipeline with the command `npm run pipeline` from `homework-4/`. The system MUST NOT need a manual action between agents.

#### Scenario: Run all bugs
- **WHEN** the user runs `npm run pipeline`
- **THEN** the system processes every bug folder in `context/bugs/` in ascending order
- **AND** the system exits with code 0 only if every bug completes

#### Scenario: Run one bug
- **WHEN** the user runs `npm run pipeline -- 002`
- **THEN** the system processes only the folder `context/bugs/002/`

#### Scenario: Unknown bug id
- **WHEN** the user passes an id that has no folder
- **THEN** the system prints an error that names the id and exits with a non-zero code
- **AND** the system starts no agent

### Requirement: Agent execution order
For each bug, the system SHALL run the agents in this order: Researcher, Research Verifier, Planner, Fixer. Then the system SHALL run Security Verifier and Unit Test Generator.

#### Scenario: Security and tests run in parallel
- **WHEN** the Fixer completes successfully
- **THEN** the system starts the Security Verifier and the Unit Test Generator at the same time

#### Scenario: Bugs run in sequence
- **WHEN** the pipeline processes more than one bug
- **THEN** the system starts bug N+1 only after all agents of bug N have finished

### Requirement: Stop on failure
The system SHALL stop the processing of a bug when a required step fails. The system MUST record the failed step in the console output and in the exit code.

#### Scenario: Verifier rejects research
- **WHEN** the Research Verifier writes a Verification Summary with result FAIL
- **THEN** the system does not start the Planner for that bug
- **AND** the system exits with a non-zero code

#### Scenario: Fixer tests fail
- **WHEN** the Fixer reports an Overall Status of FAILED
- **THEN** the system does not start the Security Verifier or the Unit Test Generator for that bug

### Requirement: Agent definition is the source of truth
Each file in `agents/` SHALL declare `name`, `model` and `effort` in its frontmatter. The system SHALL start each agent with exactly the model and effort from its own frontmatter.

#### Scenario: Model from frontmatter
- **WHEN** the runner starts an agent
- **THEN** the Claude CLI call uses the `model` and `effort` values from that agent file
- **AND** the console output shows the agent name, model and effort

#### Scenario: Missing model
- **WHEN** an agent file has no `model` value
- **THEN** the system exits with a non-zero code before it starts any agent

### Requirement: Automatic skill loading
The system SHALL add the text of each skill an agent needs to the prompt of that agent. The agent MUST NOT need to search for the skill file.

#### Scenario: Verifier receives quality skill
- **WHEN** the runner starts the Research Verifier
- **THEN** the full text of `skills/research-quality-measurement.md` is part of the agent prompt

#### Scenario: Test generator receives FIRST skill
- **WHEN** the runner starts the Unit Test Generator
- **THEN** the full text of `skills/unit-tests-FIRST.md` is part of the agent prompt

### Requirement: Per-agent tool limits
The system SHALL limit the tools of each agent to the tools its role needs. The Security Verifier MUST NOT have write access to source or test files.

#### Scenario: Security Verifier cannot edit code
- **WHEN** the Security Verifier runs
- **THEN** it can write only `security-report.md` in the bug folder
- **AND** the files in `src/` and `tests/` are unchanged after it finishes

### Requirement: Run log
The system SHALL print one status line for each agent start and each agent end. The status line SHALL show the bug id, the agent name and the result.

#### Scenario: Readable progress
- **WHEN** the pipeline runs
- **THEN** each status line shows bug id, agent name, model, effort and PASS or FAIL
