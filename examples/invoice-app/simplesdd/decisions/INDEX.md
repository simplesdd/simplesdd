# Decisions

One row per decision. The agent reads this table before every task. Past choices can change. Read why an option was rejected before trying it again.

| Date | Decision | Chosen | Rejected | By | Status | File |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 2026-12-01 | Session storage | HTTP-only cookie | Token in localStorage | user, with Fable 5.2 (high) | Active | auth.md |
| 2026-12-02 | Money amounts | Whole cents | Floating point | user | Active | constitution.md |
| 2026-12-02 | Invoice numbering | One counter that never restarts | Restart every year | Sonnet 5.5 (medium) | Replaced | invoices.md |
| 2026-12-03 | PDF engine | PDF library on the server | Headless browser | Haiku 5.5 (low) | Active | export.md |
| 2026-12-08 | Invoice numbering | Restart every January | One counter that never restarts | user | Active | invoices.md |
| 2026-12-11 | Email delivery | Our own mail server | A hosted email service | user, with Sonnet 5.5 (medium) | Active | invoices.md |
