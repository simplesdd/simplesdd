# Architecture

## Application and database
<!-- id: application-and-database -->

> The web app stores customer records and invoices together in one database.

### Details
- The app uses Next.js with TypeScript.
- The customer and invoice modules in `src/customers/` and `src/invoices/` share a PostgreSQL database.
