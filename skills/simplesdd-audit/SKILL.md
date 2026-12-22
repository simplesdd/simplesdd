---
name: simplesdd-audit
description: Check the specs in a SimpleSDD project for missing features, broken links and outdated behaviour. Use when asked to audit the specs or find gaps.
license: MIT
---

# Audit the specs

1. Read `simplesdd/WORKFLOW.md`, `simplesdd/CONSTITUTION.md` and both indexes.
2. Match each row in `simplesdd/specs/INDEX.md` to its file and exact `##` title. Check for duplicate titles, missing rows, broken code paths, `E2E` cells that name a missing test, and `Parent:` links that are missing or form a loop.
3. Compare the relevant code and tests with the summaries and details. Look for user-visible behaviour that has changed or has no spec. A spec with no code yet may be a plan.
4. Check whether each decision row has a matching entry and a reason. Keep replaced decisions as history.
5. Compare `simplesdd/ARCHITECTURE.md` topics with the relevant configuration. Flag missing technical changes, reused IDs and facts repeated in project rules. Suggest rule edits separately and wait for the user's explicit choice before applying them.

**Report in chat.** Put the most important gaps first. Give the spec title, evidence and suggested correction for each. Only change files if the user requests fixes.
