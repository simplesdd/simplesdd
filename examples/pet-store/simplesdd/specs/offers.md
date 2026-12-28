# Offers

## Offers
<!-- id: offers -->

Code: src/offers/
Confirmed: 2026-12-22 · 50cfac0b178f

> People can pay less, or give something to a friend.

## Discount code
<!-- id: discount-code -->

Parent: Offers
Code: src/offers/discount-code/
Built by: Opus 5.6 (high)
E2E: e2e/discount-code.spec.ts
Related: Pay
Confirmed: 2026-12-22 · d1d45975a8e1

> People can type a code and pay less.

### Details
- One order takes one code.
- The new price shows before people pay (see Pay).

## Gift card
<!-- id: gift-card -->

Parent: Offers
Code: src/offers/gift-card/
Built by: Opus 5.6 (high)
E2E: e2e/gift-card.spec.ts
Related: Pay
Confirmed: 2026-12-22 · d0dfca019375

> People can buy a gift card for 10, 25 or 50 €. It comes by email.

### Details
- People pay with it in the shop (see Pay).
- What is left stays on the card.

## Order again
<!-- id: order-again -->

Parent: Offers
Code: src/offers/order-again/
Built by: Sonnet 5.6 (medium)
E2E: e2e/order-again.spec.ts
Confirmed: 2026-12-22 · 83e455385419

> People can order the same things again with one click.

### Details
- The button stands in the email about the order (see Order email).

## Newsletter
<!-- id: newsletter -->

Parent: Offers
Code: src/offers/newsletter/
Built by: Haiku 5.5 (low)
Confirmed: 2026-12-22 · 74b603ca7701

> People who want it get one email a month with new offers.

### Details
- The shop asks only for the email address.
- Each email has a link that stops it.
