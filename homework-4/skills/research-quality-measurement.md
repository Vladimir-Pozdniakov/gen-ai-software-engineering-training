# Skill: Research Quality Measurement

Use this skill to rate the quality of a bug research file.
Use it when you write `research/verified-research.md`.

## Definitions

- **Reference**: one `file:line` claim with a code snippet in `research/codebase-research.md`.
- **Correct reference**: the file exists, the line exists, and the snippet equals the source text on that line. Ignore leading and trailing white space.
- **Reference share**: correct references divided by all references. Write it as a percent.
- **Root cause correct**: the reference that names the root cause is a correct reference. The snippet in it also shows the defect.

## Quality levels

| Level | Label | Condition |
|---|---|---|
| 4 | `VERIFIED` | Reference share is 100 percent. Root cause correct. |
| 3 | `MOSTLY_VERIFIED` | Reference share is 80 percent or more, and less than 100 percent. Root cause correct. |
| 2 | `PARTIAL` | Reference share is 50 percent or more, and less than 80 percent. Root cause correct. |
| 1 | `UNRELIABLE` | Reference share is less than 50 percent. Or the root cause is not correct. |

Apply the rules in this order:
1. If the root cause is not correct, the level is `UNRELIABLE`.
2. Otherwise, use the reference share to find the level.

## Planning minimum

The minimum level for planning is `MOSTLY_VERIFIED` (level 3).

- Level 3 or 4: write `Result: PASS`.
- Level 1 or 2: write `Result: FAIL`.

## How to apply

1. List every reference in the research file. Number them.
2. Open each file. Compare the line with the snippet.
3. Mark each reference as correct or not correct.
4. Calculate the reference share.
5. Check the root cause reference.
6. Select the level with the table above.
7. Write the label exactly as it appears in the table. Use no other label.

## Required output format

Write `research/verified-research.md` with these sections in this order:

1. `## Verification Summary`
2. `## Verified Claims`
3. `## Discrepancies Found`
4. `## Research Quality Assessment`
5. `## References`

The Verification Summary MUST contain these two lines:

```
Result: PASS
Research Quality: MOSTLY_VERIFIED
```

- `Result` is `PASS` or `FAIL`.
- `Research Quality` is one label from the table.

The Research Quality Assessment MUST contain:

- the level number and the label
- the count of correct references and the count of all references
- the reference share
- the root cause check (correct or not correct)
- one short reason for the level

If no discrepancy exists, the Discrepancies Found section says `None found.`
For each discrepancy, give the claimed value and the real value.
