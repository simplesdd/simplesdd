# Architecture

## Where the app runs
<!-- id: where-the-app-runs -->

Confirmed: 2026-12-23 · f8d923173e90

> The app runs on Azure Static Web Apps, on the Free plan. When Azure has a problem, nobody can shop.

### Details
- The plan allows 100 GB of traffic a month. Above that, the app stops. The limit was looked up in December 2026.
- A new version goes online through GitHub, a few minutes after each change.

## Tech stack
<!-- id: tech-stack -->

Confirmed: 2026-12-23 · 2a633c57d514

> The app uses React and TypeScript for the pages, Azure Functions for the server and Azure Cosmos DB for the data. All of it is free today.

### Details
- Azure Functions come with the Free plan of Azure Static Web Apps.
- Playwright runs the tests.
- The exact versions stand in `package.json`.

## What is saved
<!-- id: what-is-saved -->

Confirmed: 2026-12-23 · e8ae8e6d5d8e

> Orders, names, addresses and email addresses are saved in Azure Cosmos DB, on the free tier. Only the owner can log in and see them. If something breaks, the owner can bring back the data from any moment of the last 7 days.

### Details
- The owner logs in with GitHub. Everybody else shops without an account.
- Products, reviews and gift cards are saved there too. Each photo is made smaller first.
- The free tier holds 25 GB. The limit was looked up in December 2026.
- The data is in the Netherlands.
- Azure makes the copy by itself.

## Other companies
<!-- id: other-companies -->

Confirmed: 2026-12-23 · bcb75550e932

> Stripe takes the card payments and keeps a small part of each one. Resend sends the emails, on its free plan. Microsoft keeps the saved data on Azure (see What is saved).

### Details
- The app never sees the card number.
- Stripe keeps 1.5 % and 0.25 € of a payment with a standard card from the EU. Some other cards cost more. It has no monthly price.
- The free plan of Resend sends 100 emails a day.
- The prices and limits were looked up in December 2026.
- When Stripe does not work, nobody can pay. When Resend does not work, the order comes without an email.
- When GitHub does not work, the owner cannot log in, and no new version goes online. People can still shop.
- The owner made the accounts at Azure, GitHub, Stripe and Resend by hand. Never delete one of them.
- The path of a payment:

```text
people → Stripe → bank of the owner
```
