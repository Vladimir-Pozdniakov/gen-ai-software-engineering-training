# Skill: Unit Tests FIRST

Use this skill when you write unit tests.
A good unit test follows the FIRST principles. Each principle has a rule that you can check.

## F: Fast

- One test takes less than 100 ms.
- The full suite takes less than 5 seconds.
- A test does not use `setTimeout`, `sleep` or a real delay.
- A test does not call an external network. A server on `127.0.0.1` with port `0` is allowed.

## I: Independent

- A test does not need another test to run first.
- A test creates its own data. It does not read data that another test wrote.
- A test passes when it runs alone.
- A test that changes global state restores the state when it ends.

## R: Repeatable

- A test gives the same result on each run and on each machine.
- A test does not depend on the current time, random values, or the working directory.
- A test that writes files uses a temporary directory and removes it at the end.
- A test sets each environment variable that it needs, and restores the old value.

## S: Self-validating

- Each test has at least one assertion with `node:assert`.
- A test result is pass or fail. A person does not read output to decide.
- A test does not use `console.log` as its check.

## T: Timely

- A test targets code that `fix-summary.md` lists as changed.
- A test checks the behavior of the fix.
- Where possible, the test fails on the code before the fix and passes on the code after it.
- Write no test for unchanged code.

## Project rules

- Use `node:test` and `node:assert/strict`.
- Put each test file in `tests/`. Name it `*.test.js`.
- Run the tests with `npm test`.

## Required check in `test-report.md`

Write one line for each principle. Use this format:

```
F: PASS - <one short reason>
I: PASS - <one short reason>
R: PASS - <one short reason>
S: PASS - <one short reason>
T: PASS - <one short reason>
```

Write `FAIL` and the reason when a rule is not met. Do not write `PASS` without a check.
