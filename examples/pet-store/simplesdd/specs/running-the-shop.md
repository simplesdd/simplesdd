# Running the shop

## Running the shop
<!-- id: running-the-shop -->

Code: src/running-the-shop/
Confirmed: 2026-12-23 · a037813384dc

> The owner does all the work of the shop on one page.

## Owner login
<!-- id: owner-login -->

Parent: Running the shop
Code: src/running-the-shop/owner-login/
Built by: Opus 5.6 (high)
E2E: e2e/owner-login.spec.ts
Confirmed: 2026-12-23 · 42c55bad3bb6

> Only the owner can log in.

### Details
- The login goes through GitHub.

## New product
<!-- id: new-product -->

Parent: Running the shop
Code: src/running-the-shop/new-product/
Built by: Sonnet 5.6 (medium)
E2E: e2e/new-product.spec.ts
Related: Product page
Confirmed: 2026-12-23 · 2938f570eca0

> The owner can add a product with photos and a price.

### Details
- People see it right away (see Product page).

## Stock
<!-- id: stock -->

Parent: Running the shop
Code: src/running-the-shop/stock/
Built by: Opus 5.6 (high)
E2E: e2e/stock.spec.ts
Review: 1 found, 1 fixed
Related: Pay
Confirmed: 2026-12-23 · 02a51e412bff

> The shop counts how many of each product are left.

### Details
- Each paid order takes its products out of the stock (see Pay).

## Low stock email
<!-- id: low-stock-email -->

Parent: Running the shop
Code: src/running-the-shop/low-stock-email/
Built by: Haiku 5.5 (low)
E2E: e2e/low-stock.spec.ts
Confirmed: 2026-12-23 · f150af509251

> The owner gets an email when only 5 of a product are left.

### Details
- One email a day holds all such products.

## Order list
<!-- id: order-list -->

Parent: Running the shop
Code: src/running-the-shop/order-list/
Built by: Sonnet 5.6 (medium)
E2E: e2e/order-list.spec.ts
Related: Order email
Confirmed: 2026-12-23 · 134ec0530f08

> The owner sees all orders, the newest first, and marks each one as sent.

### Details
- The mark sends the email to the buyer (see Order email).

## Refund
<!-- id: refund -->

Parent: Running the shop
Code: src/running-the-shop/refund/
Built by: Opus 5.6 (high)
E2E: e2e/refund.spec.ts
Related: Return
Confirmed: 2026-12-23 · 257ed46ba959

> The owner can give the money back with one click.

### Details
- It is for orders that came back (see Return).

## Sales
<!-- id: sales -->

Parent: Running the shop
Code: src/running-the-shop/sales/
Built by: Haiku 5.5 (low)
Confirmed: 2026-12-23 · b17ddbe07291

> The owner sees how much the shop sold in each month.

### Details
- Orders that came back do not count.
