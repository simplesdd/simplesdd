# Invoices

## Invoices
<!-- id: invoices -->

Code: src/invoices/

> You can make an invoice, send it to a customer and see if it is paid.

## Create an invoice
<!-- id: create-an-invoice -->

Parent: Invoices
Code: src/invoices/editor/
Built by: Fable 5.2 (high)
E2E: e2e/invoice.spec.ts

> You pick a customer and add lines with a description, a quantity and a price. The total is worked out for you.
> An invoice stays a draft until you send it.

### Chosen by the agent
- The due date is 14 days after the invoice date, unless you set another one.
- An invoice has one tax rate, from 0 to 100 percent.
- All amounts are in euros.
- An invoice cannot have a discount.

### Details
- At least one line is required.
- The tax is rounded once, at the end. Half a cent goes up: 10 % of 0.25 € is 0.03 €.
- A draft can be changed or deleted.

## Invoice numbers
<!-- id: invoice-numbers -->

Parent: Invoices
Code: src/invoices/number.ts
Built by: Fable 5.2 (high)
E2E: e2e/numbers.spec.ts
Related: Send an invoice by email

> Every invoice gets a number that can never be changed or used twice.
> The number starts with the year and counts from 1 again every January.

### Details
- Format `2026-0001`: the year, a dash, four digits.
- The year is the year of the invoice date, in the time zone of the company (see Company details).
- An invoice gets its number when it is sent (see Send an invoice by email). A deleted draft does not use up a number.
- After `9999` the number grows to five digits: `2026-10000`.

## Send an invoice by email
<!-- id: send-an-invoice-by-email -->

Parent: Invoices
Code: src/invoices/send.ts
Built by: Sonnet 5.5 (medium)

> You send an invoice to the customer by email with one click. The PDF is attached.
> A sent invoice can no longer be changed.

### Chosen by the agent
- You cannot send an invoice to a customer who has no billing address.
- You cannot send the same invoice a second time.

### Details
- The email goes to the customer's email address. You can add one copy address.
- The subject is "Invoice", the invoice number and your company name.
- The attachment is the same file as the download (see PDF export).
- If the mail server refuses the message, the invoice stays a draft and you see the error.

## Mark as paid
<!-- id: mark-as-paid -->

Parent: Invoices
Code: src/invoices/paid.ts
Built by: Sonnet 5.5 (medium)
E2E: e2e/paid.spec.ts

> You mark a sent invoice as paid with one click. A second click takes the mark away.

### Chosen by the agent
- An invoice is paid in full or not at all.
