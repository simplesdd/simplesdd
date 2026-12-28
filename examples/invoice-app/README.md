# Invoice App

A small app that makes and sends invoices, built by vibe coding.

**One spec group and six specs that stand alone.** [Invoices](simplesdd/specs/invoices.md#invoices) says how you make an invoice, send it and mark it as paid. The login, the company, the customers, the PDF, the reminders and the totals have [a file each](simplesdd/specs/).

**What the lines under a title tell you.** [PDF export](simplesdd/specs/export.md) has the line `Built by: Haiku 5.5 (low)` and no line `E2E:`. A small model built it, and no end-to-end test covers it. [Payment reminders](simplesdd/specs/reminders.md) has no line `Built by:`: it is not built yet.

**What the agent chose.** The PDF leaves out the company logo when the image is over 1 MB. You did not ask for that, so it stands under “Chosen by the agent”.

**What you cannot see in the app.** The [architecture](simplesdd/ARCHITECTURE.md) says where the app runs, what is saved, who can see the invoices and what other companies see.

**Constitution and decisions.** The [constitution](simplesdd/CONSTITUTION.md) has three rules for the whole app. Four [decisions](simplesdd/decisions/INDEX.md) say what was dropped and why. When you ask to keep the login token in localStorage, your agent reads there that you turned this down on 1 December.

This example holds no code of the app. To open its dashboard from the repository root, run

```sh
node bin/simplesdd.mjs dashboard --dir examples/invoice-app
```
