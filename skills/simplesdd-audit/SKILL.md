---
name: simplesdd-audit
description: Check the specs in a SimpleSDD project for missing features, broken links and outdated behaviour. Use when asked to audit the specs or find gaps.
license: MIT
---

# Audit the specs

1. Read `simplesdd/WORKFLOW.md`, `simplesdd/CONSTITUTION.md`, all files in `simplesdd/specs/` and `simplesdd/decisions/INDEX.md`.
2. Check the lines beside each title: `Code:` paths that do not exist, `E2E:` lines that name a missing test, `Related:` lines that name a missing title or only a mention, and `Parent:` lines that are missing or form a loop. Look for duplicate titles.
3. Compare the relevant code and tests with the full specs. Look for user-visible behaviour that has changed or has no spec. A spec with no code yet may be a plan. Look for a page outside `simplesdd/` with facts that the builder needs and that no spec or topic holds.
4. Check whether each row in `simplesdd/decisions/INDEX.md` still holds and has a reason.
5. Compare `simplesdd/ARCHITECTURE.md` with the code and the configuration. Check that it answers the questions in the workflow: where the product runs, what it is built with, what is kept, who can get in, which companies get data, what costs money, what still works when one part is down, what was set up by hand and must never be deleted. Flag reused IDs, facts repeated in project rules, and rules that the product breaks today with no word about it in a summary. Suggest rule edits separately and wait for the user's explicit choice before applying them.
6. Compare each visual in `simplesdd/visuals/` with the specs that it explains. Look for a value that differs and for a spec that says more than the visual shows.

**Report in chat.** Put the most important gaps first. Give the spec title, evidence and suggested correction for each. Only change files if the user requests fixes.
