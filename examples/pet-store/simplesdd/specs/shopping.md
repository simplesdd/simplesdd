# Shopping

## Shopping
<!-- id: shopping -->

Code: src/shopping/
Confirmed: 2026-12-18 · 2f1f78bbdd2a

> People buy food and toys for their pet.

## Search
<!-- id: search -->

Parent: Shopping
Code: src/shopping/search/
Built by: Sonnet 5.6 (medium)
E2E: e2e/search.spec.ts
Confirmed: 2026-12-18 · 728cef014d30

> People can search for food and toys by name.

### Details
- Big and small letters make no difference.
- When nothing matches, the page says “Nothing found”.

## Cart
<!-- id: cart -->

Parent: Shopping
Code: src/shopping/cart/
Built by: Sonnet 5.6 (medium)
E2E: e2e/cart.spec.ts
Confirmed: 2026-12-18 · dbc328c0026a

> People can put things in the cart and take them out.

### Details
- The buttons + and – change the number of each thing.
- The cart stays full when people close the browser.

## Pay
<!-- id: pay -->

Parent: Shopping
Code: src/shopping/pay/, src/api/pay.ts
Built by: Opus 5.6 (high, ultracode)
E2E: e2e/pay.spec.ts, e2e/failed-payment.spec.ts
Review: 2 found, 2 fixed
Simplify: 3 applied

> People see the full price, with delivery, and pay by card. If the payment fails, nothing is charged and the cart stays full.

### Details
- Visa and Mastercard work.
- The button shows the amount, like “Pay 23 €”.
- A second click does not pay twice.
- After the payment people see the number of their order.

## Order email
<!-- id: order-email -->

Parent: Shopping
Code: src/shopping/email/
Built by: Sonnet 5.6 (medium)
E2E: e2e/email.spec.ts
Confirmed: 2026-12-18 · 980c5f2cd8c0

> People get an email when their order is on its way.

### Details
- The email says what is in the order and on which day it comes.

## Delivery
<!-- id: delivery -->

Parent: Shopping
Code: src/shopping/delivery/
Built by: Sonnet 5.6 (medium)
E2E: e2e/delivery.spec.ts

> The order comes in 2 days. Delivery costs 3 €.

### Details
- Saturday and Sunday count too.

## Return
<!-- id: return -->

Parent: Shopping
Code: src/shopping/return/
Built by: Opus 5.6 (high)
Confirmed: 2026-12-27 · 23196b21b7ba

> People can send an order back within 30 days.

### Chosen by the agent
- People pay for sending it back.
- Opened food cannot be sent back.

### Details
- The 30 days start on the day when the order comes.
- The money goes back to the same card.
