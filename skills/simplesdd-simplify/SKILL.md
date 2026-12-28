---
name: simplesdd-simplify
description: Simplify or refactor code in a SimpleSDD project while preserving the behaviour described in its specs.
license: MIT
---

# Simplify the code

1. Follow `simplesdd/WORKFLOW.md`. Find the requested features in `simplesdd/specs/`. The line `Code:` beside a title names the code.
2. Read the full specs and run the relevant tests to establish the current behaviour.
3. Remove unnecessary code and duplication within scope. Preserve the behaviour, including limits, errors and edge cases.
4. Run the tests again. Resolve any regressions introduced by the refactor. If code moved, update the line `Code:`.

**Report in chat.** Explain what became simpler and how you checked it. Keep the spec text unchanged when the behaviour stays the same.

**Write the result beside the title** of each spec whose code you went through: `Simplify: 3 applied`. Count only the changes in the code of this spec.
