# Architecture

## Where the app runs
<!-- id: where-the-app-runs -->

> The app, its database and the mail server run on our own computer in the office. Nothing costs money each month. When this computer is off, nobody can open the app.

### Details
- The app is built with Next.js and TypeScript.
- A new version is copied to this computer after each change. The app is away for about a minute.
- When only the database stops, the app opens but shows no customers and no invoices.
- When only the mail server stops, an invoice stays a draft (see Send an invoice by email).

## What is saved
<!-- id: what-is-saved -->

> Customers, invoices and the details of our company are saved in one database. Every night a copy goes to a second disk. Both stand in the same office, so a fire can destroy both.

### Details
- The database is PostgreSQL.
- The copies of the last 30 nights stay.

## Who can see the invoices
<!-- id: who-can-see-the-invoices -->

> Everyone who can log in sees all customers and all invoices (see Google login). Nobody else can open the app.

## Other companies
<!-- id: other-companies -->

> Google checks who logs in and sees the names and emails of our own people. It gets no data of our customers.

### Details
- When Google does not work, nobody can log in. People who are logged in can work as usual.
