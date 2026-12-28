# Customer list

## Customer list
<!-- id: customer-list -->

Code: src/customers/
Built by: Sonnet 5.5 (medium)
E2E: e2e/customers.spec.ts

> You keep a list of customers with a name, an email and a billing address.
> A customer who has invoices cannot be deleted, only archived.

### Chosen by the agent
- An archived customer is hidden from the list and cannot get new invoices.
- The email must be unique among customers that are not archived.

### Details
- The name and the email are required.
- The list shows 50 customers per page, sorted by name.
