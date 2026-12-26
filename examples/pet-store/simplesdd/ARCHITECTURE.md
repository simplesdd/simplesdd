# Architecture

## Where the app runs
<!-- id: where-the-app-runs -->

> The app runs on Azure Static Web Apps, on the Free plan. When Azure has a problem, nobody can shop.

### Details
- The plan allows 100 GB of traffic a month. Above that, the app stops. The limit was looked up in December 2026.
- A new version goes online through GitHub, a few minutes after each change.

## What is saved
<!-- id: what-is-saved -->

> Orders, names, addresses and email addresses are saved in Azure Cosmos DB, on the free tier. If something breaks, the owner can bring back the data from any moment of the last 7 days.

### Details
- The free tier holds 25 GB. The limit was looked up in December 2026.
- The data is in the Netherlands.
- Azure makes the copy by itself.

## Who can log in
<!-- id: who-can-log-in -->

> Only the owner can log in, to see the orders. Everybody else shops without an account.

### Details
- The owner logs in with GitHub.

## Other companies
<!-- id: other-companies -->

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
