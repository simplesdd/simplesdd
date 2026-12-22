# Architecture

## Shared stock
<!-- id: shared-stock -->

> The shop and the pickup page use the same stock count. The alert service reads that count too.

### Details
- The stock service in `src/stock/` keeps the available count for each product.
- The pickup service in `src/pickup/` sends reservations and cancellations to the stock service.
- The catalog in `src/catalog/` reads the available count from the stock service.
