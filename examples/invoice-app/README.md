# Example: an invoice app after twelve days

This is an illustration. It shows the `simplesdd/` folder of a small invoicing app after twelve days of work.
The app's code is not in this repo.

This project keeps two things of an older format: a checkbox in each spec and a second file for decisions. For the current format see [Pet Store](../pet-store/).

Look at the result first:

- [Project rules](simplesdd/CONSTITUTION.md) chosen by the owner
- [Architecture](simplesdd/ARCHITECTURE.md) of the app and its database
- [simplesdd/specs/](simplesdd/specs/): every feature, and how it was built
- [simplesdd/decisions/INDEX.md](simplesdd/decisions/INDEX.md): what was chosen and what was rejected

To build the dashboard yourself, from the root of this repo:

```text
node bin/simplesdd.mjs dashboard --dir examples/invoice-app
```

## What the lines under a title tell you in ten seconds

```markdown
## Google login

Code: src/auth/
Built by: Fable 5.2 (high)
E2E: e2e/login.spec.ts
```

- **Google login.** A strong model at high effort built it, and an end-to-end test covers it.
- **PDF export.** `Built by: Haiku 5.5 (low)` and no line `E2E:`. A small model at low effort, and no test. Look here first.
- **Payment reminders.** No line `Built by:`. Specified, not built.

## The twelve days, step by step

This older project has five rules and a test command under Details. You added rule 6, One stack. The [architecture](simplesdd/ARCHITECTURE.md) names the language and database in use.

New projects start with an empty constitution. You add the rules in the dashboard or in the file.

### 1 December: "Add Google login."

The agent asked one question: keep the session in a cookie or in localStorage? You chose the cookie.

```text
SimpleSDD
+ specs/auth.md        Google login: new spec, built by Fable 5.2 (high)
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

The agent wrote the path of the test beside the title: `E2E: e2e/login.spec.ts`. You read the four scenarios.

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

A person who reads only summaries sees the empty box and knows the summary leaves something out. The dashboard shows the question on the spec.

The agent also logged its own choice of PDF engine in `decisions/export.md`, because the engine is a library.

### 4 December: "Spec payment reminders. Do not build yet."

The agent wrote the spec in `specs/reminders.md`, with no line `Built by:`. No code.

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
~ specs/invoices.md       Invoice numbers: Details follow the new summary, built by Fable 5.2 (high), E2E e2e/numbers.spec.ts
~ decisions/invoices.md   Invoice numbering 2026-12-02: Replaced. New: restart every January
~ decisions/INDEX.md      Invoice numbering: old row Replaced, new row added
```

Nobody has reviewed the new code yet.

### 9 to 12 December: four more features

| Day | Request | Built by | After that |
| :--- | :--- | :--- | :--- |
| 9 | "Add a customer list." | Sonnet 5.5 (medium) | Reviewed and e2e-tested by Opus 5.5 (high) on the 10th |
| 10 | "Add the invoice editor." | Fable 5.2 (high) | Simplified, reviewed, 5 e2e scenarios that you read, security-reviewed |
| 11 | "Send an invoice by email." | Sonnet 5.5 (medium) | Reviewed by the same model in the same session |
| 12 | "Add monthly totals." | Haiku 5.5 (medium) | Nothing yet |

On the 11th the agent asked: a hosted email service, or your own mail server? You chose your own server. That is the sixth decision.
