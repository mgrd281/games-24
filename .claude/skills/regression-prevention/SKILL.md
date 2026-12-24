---
name: regression-prevention
description: Quality gate for this repository. Use before calling a theme or tooling change finished, before committing or opening a pull request, when a check fails, and when a fixed bug needs a test so it cannot return.
---

# Regression Prevention

## Purpose

Show with evidence that a change works and that nothing else broke. `main` is connected to the shop, so a mistake that is merged can reach customers.

## Activation Conditions

- A change to theme files, `tools/`, `tests/` or `.github/` is ready to be committed.
- A check fails locally or in GitHub Actions.
- A bug was found, whether by a person or a test.

## Required Context

- `package.json` for the commands and `docs/engineering/QUALITY_STANDARDS.md` for the limits.
- What the local simulation can show and what it cannot, described in the same document.

## Workflow

1. Reproduce the problem or state the expected behaviour as a failing test. Run it and read the failure. It has to fail for the expected reason.
2. Implement the smallest change that makes it pass.
3. Run the narrow test, then `npm run check`.
4. Break the change on purpose, for example by removing the new condition, and confirm that the test fails. Restore it.
5. Look at the page in a browser when anything visible changed, at 390 px and 1280 px.
6. Read the complete diff once as a reviewer. Remove everything the task does not need.
7. For a repeated mistake, add an entry to `docs/engineering/LESSONS_LEARNED.md`.

## Best Practices

- Test what a customer notices: list, price, cart, message, focus. Avoid tests of internal method names.
- Wait for a condition, not for a fixed time.
- Pure logic goes to `tests/unit`, anything with clicks to `tests/browser`.
- Lower the baseline with `npm run check:baseline` in the same commit that fixes old findings.

## Common Mistakes

- Raising the baseline or `a11y-known.json` to get a green result.
- Reporting "tests pass" from an earlier run, before the last edit.
- Treating a green local run as proof for checkout, payment, consent or apps.
- Testing only the first page load. Many defects appear after a section re-render or with the back button.

## Validation Rules

- Never delete, skip or weaken a test to hide a failure. If a test is wrong, explain why and correct it.
- Every number in a report comes from a command that ran after the last change.
- New accessibility findings are fixed, not recorded as known.

## Quality Checklist

- [ ] The new test failed before the change and passes now
- [ ] `npm run check` passes completely
- [ ] No new console, script or network errors
- [ ] Phone and desktop checked for visible changes
- [ ] No secrets, customer data or unpublished shop details in the diff
- [ ] Open points are named

## Acceptance Criteria

All commands below end with exit code 0 on the final state of the files, and the report names what was not tested.

## Output Format

| Check | Command | Result |
| --- | --- | --- |
| Static | `npm run check:static` | exit code, new findings |
| Unit | `npm run test:unit` | passed / failed |
| Browser | `npm run test:browser` | passed / failed |
| Skills | `npm run skills:verify` | exit code |

Followed by "Nicht geprüft" with the reason for each gap.

## Examples

- The first version of the infinite scroll test passed even with the protection removed, because it only went back. Adding the step forward made it detect the defect.

## Failure Handling

- A failure that also occurs without your change: confirm with `git stash`, record it in `docs/engineering/KNOWN_ISSUES.md`, tell the user, and do not mix the fix into the current task.
- An unstable test: find the missing condition. Do not add retries.
- `.cache/standard-events.js` cannot be downloaded: browser tests need access to `cdn.shopify.com` once.

## Verification Methods

- Exit codes and output of the commands above
- `git diff` against the last commit
- The GitHub Actions run of the branch
