# Customers

## Customer list

Code: src/customers/
Built by: Sonnet 5.5 (medium)
E2E: e2e/customers.spec.ts

> You keep a list of customers with a name, an email and a billing address.
> A customer who has invoices cannot be deleted, only archived.

- [x] Details match the summary

### Details
- Required: name and email. The billing address is required before the first invoice is sent.
- The email must be unique among customers that are not archived.
- An archived customer is hidden from the list and cannot get new invoices.
- The list shows 50 customers per page, sorted by name.
- Not included: import from a file, more than one contact per customer.
