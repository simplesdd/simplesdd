# Specs

One row per feature. `[x]` = built and all its tests pass. `[ ]` = not built yet, or a test fails. `-` = not yet, or nobody.

| Status | Feature | Spec | Code | Built | Simplify | Review | E2E | Security |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [x] | Google login | auth.md | src/auth/ | 2026-12-01 Fable 5.2 (high) | 2026-12-02 Sonnet 5.5 (medium) | 2026-12-02 Opus 5.5 (high) | 4 scenarios, 2026-12-03 Opus 5.5 (high), checked by user | 2026-12-03 Opus 5.5 (high) |
| [x] | Invoice numbers | invoices.md | src/invoices/number.ts | 2026-12-08 Fable 5.2 (high) | - | - | 2 scenarios, 2026-12-08 Fable 5.2 (high) | - |
| [x] | PDF export | export.md | src/export/ | 2026-12-03 Haiku 5.5 (low) | - | - | - | - |
| [ ] | Payment reminders | reminders.md | - | - | - | - | - | - |
| [x] | Customer list | customers.md | src/customers/ | 2026-12-09 Sonnet 5.5 (medium) | - | 2026-12-10 Opus 5.5 (high) | 3 scenarios, 2026-12-10 Opus 5.5 (high) | - |
| [x] | Create an invoice | invoices.md | src/invoices/editor/ | 2026-12-10 Fable 5.2 (high) | 2026-12-10 Sonnet 5.5 (medium) | 2026-12-11 Opus 5.5 (high) | 5 scenarios, 2026-12-11 Opus 5.5 (high), checked by user | 2026-12-12 Opus 5.5 (high) |
| [x] | Send an invoice by email | invoices.md | src/invoices/send.ts | 2026-12-11 Sonnet 5.5 (medium) | - | 2026-12-11 Sonnet 5.5 (medium) | - | - |
| [x] | Monthly totals | reports.md | src/reports/ | 2026-12-12 Haiku 5.5 (medium) | - | - | - | - |
