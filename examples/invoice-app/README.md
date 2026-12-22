# Example: an invoice app after twelve days

This is an illustration. It shows the `simplesdd/` folder of a small invoicing app after twelve days of work.
The app's code is not in this repo.

Look at the result first:

- [Project rules](simplesdd/CONSTITUTION.md) chosen by the owner
- [Architecture](simplesdd/ARCHITECTURE.md) of the app and its database
- [simplesdd/specs/INDEX.md](simplesdd/specs/INDEX.md): every feature, and how it was built
- [simplesdd/decisions/INDEX.md](simplesdd/decisions/INDEX.md): what was chosen and what was rejected

To build the dashboard yourself, from the root of this repo:

```text
node bin/simplesdd.mjs dashboard --dir examples/invoice-app
```

## What the index tells you in ten seconds

Four of the eight rows. The columns `Spec` and `Code` are left out here.

| Status | Feature | Built | Simplify | Review | E2E | Security |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| [x] | Google login | 2026-12-01 Fable 5.2 (high) | 2026-12-02 Sonnet 5.5 (medium) | 2026-12-02 Opus 5.5 (high) | 4 scenarios, 2026-12-03 Opus 5.5 (high), checked by user | 2026-12-03 Opus 5.5 (high) |
| [x] | Invoice numbers | 2026-12-08 Fable 5.2 (high) | - | - | 2 scenarios, 2026-12-08 Fable 5.2 (high) | - |
| [x] | PDF export | 2026-12-03 Haiku 5.5 (low) | - | - | - | - |
| [ ] | Payment reminders | - | - | - | - | - |

- **Google login.** Built, simplified, reviewed by another model, four e2e scenarios that you read, security-reviewed. Every column is filled.
- **Invoice numbers.** Rebuilt on 8 December with two e2e scenarios. Nobody reviewed the new code yet.
- **PDF export.** A small model at low effort. Never reviewed, no e2e tests. Look here first.
- **Payment reminders.** Specified, not built.

## The twelve days, step by step

This older project has five rules and a test command under Details. You added rule 6, One stack. The [architecture](simplesdd/ARCHITECTURE.md) names the language and database in use.

New projects start with an empty constitution. Type `simplesdd-constitution` in chat to ask your agent for proposals and choose which changes to save.

### 1 December: "Add Google login."

The agent asked one question: keep the session in a cookie or in localStorage? You chose the cookie.

```text
SimpleSDD
+ specs/auth.md        Google login: new spec
~ specs/INDEX.md       Google login [x], Built 2026-12-01 Fable 5.2 (high)
+ decisions/auth.md    Session storage: cookie, not localStorage
~ decisions/INDEX.md   Session storage: new row
```

### 2 and 3 December: Google login gets every check

Login is the part that must not break. So you asked for every check, each time with a model that did not write the code:

```text
You: "Simplify Google login."                    Sonnet 5.5 (medium)
You: "Review Google login."                      Opus 5.5 (high)
You: "Write e2e tests for Google login."         Opus 5.5 (high): 4 scenarios
You: "Do a security review of Google login."     Opus 5.5 (high)
```

Each one wrote its name in the index. You read the four scenarios and said so. The agent added `checked by user`.

### 2 December: "Amounts are whole cents, never floating point. Make it a rule."

```text
SimpleSDD
~ CONSTITUTION.md              rule 7: Money is exact
+ decisions/constitution.md    Money amounts: whole cents, not floating point
~ decisions/INDEX.md           Money amounts: new row
```

### 2 December: "Add invoice numbers."

Sonnet 5.5 (medium) built the feature. The model chose one counter that never restarts. An invoice number is a data format, so the model logged the choice, with "restart every year" as rejected.
Opus 5.5 (high) reviewed it the same day.

### 3 December: "Add PDF export."

Built fast, with a small model at low effort. The agent added a limit that the summary does not mention. So it left the box empty and asked:

```markdown
- [ ] Details match the summary — the PDF leaves out the company logo when the image is over 1 MB. The summary does not say that. Keep the limit, or shrink the image instead?
```

A person who reads only summaries sees the empty box and knows the summary leaves something out. The dashboard shows the question on the spec, under "Waiting for your answer".

The agent also logged its own choice of PDF engine in `decisions/export.md`, because the engine is a library.

### 4 December: "Spec payment reminders. Do not build yet."

The agent wrote the spec and one index row with status `[ ]`. No code.

### 5 December: "Keep the login token in localStorage, so our browser extension can read it."

The agent did not write code. It answered:

> You rejected this on 2026-12-01, with Fable 5.2 (high). A script injected into the page can read localStorage. It cannot read an HTTP-only cookie. Do you want to override that decision?

You said no. Nothing changed.

### 8 December: “Restart invoice numbers every January.”

The agent updated the summary.

```diff
 > Every invoice gets a number that can never be changed or used twice.
-> Numbers count up and never start again.
+> The number starts with the year and counts from 1 again every January.
```

You also asked for end-to-end tests.

The agent checked why the old choice was made. Adding the year keeps the numbers unique, so it recorded the new decision and kept the old one in the history.

```text
SimpleSDD
~ specs/invoices.md       Invoice numbers: Details follow the new summary
~ specs/INDEX.md          Invoice numbers [x], Built 2026-12-08 Fable 5.2 (high), Simplify -, Review -, Security -, E2E 2 scenarios
~ decisions/invoices.md   Invoice numbering 2026-12-02: Replaced. New: restart every January
~ decisions/INDEX.md      Invoice numbering: old row Replaced, new row added
```

`Review` went back to `-`. Nobody has checked the new code.

### 9 to 12 December: four more features

| Day | Request | Built by | After that |
| :--- | :--- | :--- | :--- |
| 9 | "Add a customer list." | Sonnet 5.5 (medium) | Reviewed and e2e-tested by Opus 5.5 (high) on the 10th |
| 10 | "Add the invoice editor." | Fable 5.2 (high) | Simplified, reviewed, 5 e2e scenarios that you read, security-reviewed |
| 11 | "Send an invoice by email." | Sonnet 5.5 (medium) | Reviewed by the same model in the same session |
| 12 | "Add monthly totals." | Haiku 5.5 (medium) | Nothing yet |

On the 11th the agent asked: a hosted email service, or your own mail server? You chose your own server. That is the sixth decision.

## What the dashboard shows on 12 December

| Line | Count |
| :--- | :--- |
| Built, tests pass | 7 of 8 |
| Simplified | 2 of 8 |
| Reviewed | 4 of 8 |
| E2E tests | 4 of 8, 14 scenarios |
| E2E checked by you | 2 of 8 |
| Security review | 2 of 8 |
| Details match the summary | 7 of 8 |

- **Waiting for your answer:** the logo question of PDF export.
- **Worth a look, first:** PDF export. Never reviewed, no e2e tests, no security review, low effort, open question.
- **Self-reviewed:** Send an invoice by email. The model that built it also reviewed it.
- **Decided by a model alone:** the PDF engine, by Haiku 5.5 (low).
