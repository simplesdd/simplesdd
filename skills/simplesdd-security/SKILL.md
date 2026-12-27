---
name: simplesdd-security
description: Review how features in a SimpleSDD project protect user data and enforce access rules when the user requests a security review.
license: MIT
---

# Review data protection

1. Follow `simplesdd/WORKFLOW.md`. Find the relevant specs in `simplesdd/specs/`. The line `Code:` beside a title names the code.
2. Read the project rules, the full specs and `simplesdd/ARCHITECTURE.md`. Identify who should be able to read or change each kind of data and which companies receive it.
3. Check that the implementation enforces those permissions, validates inputs and keeps private data out of logs, errors and unrelated responses.
4. Run relevant existing tests and identify where the expected protections lack test coverage.

**Report in chat.** For each concern, give the file location, impact and suggested fix. Keep private data out of the report. Apply fixes only when requested.
