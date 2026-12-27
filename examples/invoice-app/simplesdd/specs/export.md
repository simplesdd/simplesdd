# Export

## PDF export

Code: src/export/
Built by: Haiku 5.5 (low)

> Download any sent invoice as a PDF. It shows the same data as the invoice page.

- [ ] Details match the summary — the PDF leaves out the company logo when the image is over 1 MB. The summary does not say that. Keep the limit, or shrink the image instead?

### Details
- The invoice page has a "Download PDF" button. File name: `invoice-`, the invoice number, `.pdf`.
- A4, portrait. One page holds 20 lines. Longer invoices continue on the next page.
- A draft cannot be exported.
- Amounts are shown in the invoice currency with two decimals.
- The logo is left out when the image file is over 1 MB.
