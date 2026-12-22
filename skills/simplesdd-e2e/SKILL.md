---
name: simplesdd-e2e
description: Write or extend end-to-end tests for features in a SimpleSDD project. Use when the user asks for tests of the product as a user would experience it.
license: MIT
---

# Write end-to-end tests

1. Follow `simplesdd/WORKFLOW.md`. Find the relevant specs and code paths in `simplesdd/specs/INDEX.md`.
2. Read the summaries, details and existing tests. Identify uncovered user actions and outcomes, including limits and errors.
3. Use the project’s existing test setup. Exercise the product through its screen, API, command line or public library interface.
4. Write a scenario for each missing case. For example, reserve the last bag, check that nobody else can buy it and verify that it returns to stock when the hold expires.
5. Run the scenarios. If a failure reveals a mismatch, explain it without changing the expected result to match the bug.
6. In `simplesdd/specs/INDEX.md`, write the path of the test file in the `E2E` cell of each spec that it covers.

**Report in chat.** Summarize the scenarios, results and any gaps. Keep test results out of the specs.
