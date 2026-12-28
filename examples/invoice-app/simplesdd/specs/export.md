# PDF export

## PDF export
<!-- id: pdf-export -->

Code: src/export/
Built by: Haiku 5.5 (low)

> Download any sent invoice as a PDF. It shows the same data as the invoice page.

### Chosen by the agent
- The PDF leaves out the company logo when the image is over 1 MB.

### Details
- The invoice page has a "Download PDF" button. File name: `invoice-`, the invoice number, `.pdf`.
- A4, portrait. One page holds 20 lines. Longer invoices continue on the next page.
- Amounts have two decimals.
