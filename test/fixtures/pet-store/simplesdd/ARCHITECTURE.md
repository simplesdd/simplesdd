# Architecture

## Where data is kept
<!-- id: where-data-is-kept -->

> The stock and the reservations stand in one database on a rented server. Every night a copy is made. Only the store’s staff see phone numbers, and no other company gets them.

### Chosen by the agent
- The nightly copy stays on the same server. If the server breaks, both are lost.

### Details
- The shop, the pickup page and the alerts use the same stock count:

```text
shop, pickup page → stock count → low stock email
```

- The count is kept by `src/stock/`. The pages are in `src/catalog/` and `src/pickup/`.

## Where the shop runs
<!-- id: where-the-shop-runs -->

> The shop runs on one rented server, for about 12 € a month. When it stops, nobody can shop or reserve food. Nothing else costs money.

### Details
- The price was looked up in December 2026.
- The low stock email goes out from the same server.
