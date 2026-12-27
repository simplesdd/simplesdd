# Invoices

## Invoice numbers

Code: src/invoices/number.ts
Built by: Fable 5.2 (high)
E2E: e2e/numbers.spec.ts

> Every invoice gets a number that can never be changed or used twice.
> The number starts with the year and counts from 1 again every January.

- [x] Details match the summary

### Details
- Format `2026-0001`: the year, a dash, four digits.
- The year is the year of the invoice date, in the company's time zone.
- An invoice gets its number when it is sent, not when the draft is created.
- A deleted draft does not use up a number.
- After `9999` the number grows to five digits: `2026-10000`.

## Create an invoice

Code: src/invoices/editor/
Built by: Fable 5.2 (high)
E2E: e2e/invoice.spec.ts

> You pick a customer and add lines with a description, a quantity and a price. The total is worked out for you.
> An invoice stays a draft until you send it.

- [x] Details match the summary

### Details
- A line has a description, a quantity and a unit price. At least one line is required.
- One tax rate per invoice, from 0 to 100 percent.
- Totals follow the rule "Money is exact": whole cents, rounded once at the end.
- A draft can be changed or deleted. A sent invoice cannot be changed.
- The due date is 14 days after the invoice date, unless you set another one.
- Not included: discounts, more than one currency per invoice.

## Send an invoice by email

Code: src/invoices/send.ts
Built by: Sonnet 5.5 (medium)

> You send an invoice to the customer by email with one click. The PDF is attached.
> A sent invoice can no longer be changed.

- [x] Details match the summary

### Details
- The email goes to the customer's email address. You can add one copy address.
- The subject is "Invoice", the invoice number and your company name.
- The attachment is the file from the feature "PDF export".
- The invoice gets its number at this moment: see the feature "Invoice numbers".
- If the mail server refuses the message, the invoice stays a draft and you see the error.
- Not included: sending again, delivery tracking.
