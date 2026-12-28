# Decisions

What the user tried and dropped, or turned down. One row is the whole decision.

| Date | Decision | Chosen | Rejected | Why |
| :--- | :--- | :--- | :--- | :--- |
| 2026-12-01 | Session storage | HTTP-only cookie | Token in localStorage | A script injected into the page can read localStorage. It cannot read an HTTP-only cookie. |
| 2026-12-02 | Money amounts | Whole cents | Floating point | 0.1 + 0.2 is not 0.3 in floating point. An invoice total must be exact. |
| 2026-12-08 | Invoice numbering | Restart every January | One counter that never restarts | The accountant files invoices by year and wants the year in the number. |
| 2026-12-11 | Email delivery | Our own mail server | A hosted email service | An invoice holds customer data. A hosted service would be one more company that processes it. |
