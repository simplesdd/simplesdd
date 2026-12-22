# Auth decisions

## 2026-12-01 — Session storage
- **Chosen:** HTTP-only cookie
- **Rejected:** Token in localStorage
- **Why:** A script injected into the page can read localStorage. It cannot read an HTTP-only cookie.
- **By:** user, with Fable 5.2 (high)
- **Status:** Active
