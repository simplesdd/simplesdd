# Products

## Products
<!-- id: products -->

Code: src/products/
Confirmed: 2026-12-19 · ba7a99a5b8b3

> People see what the shop sells, with photos and prices.

## Product page
<!-- id: product-page -->

Parent: Products
Code: src/products/product-page/
Built by: Sonnet 5.6 (medium)
E2E: e2e/product-page.spec.ts
Confirmed: 2026-12-19 · c685451303b7

> Each product has its own page with photos, the price and what is inside.

### Details
- One button puts it in the cart (see Cart).
- Food shows for which pet and age it is.

## Photos
<!-- id: photos -->

Parent: Products
Code: src/products/photos/
Built by: Haiku 5.5 (low)
E2E: e2e/photos.spec.ts
Confirmed: 2026-12-19 · 4d9e49aa6f9e

> People can make each photo bigger.

### Details
- On a phone two fingers work too.

## Filter
<!-- id: filter -->

Parent: Products
Code: src/products/filter/
Built by: Sonnet 5.6 (medium)
E2E: e2e/filter.spec.ts
Confirmed: 2026-12-19 · f872b01ccbf4

> People can show only things for dogs, cats, birds or fish.

### Details
- It also works on the results of a search (see Search).

## Reviews
<!-- id: reviews -->

Parent: Products
Code: src/products/reviews/
Built by: Sonnet 5.6 (medium)
E2E: e2e/reviews.spec.ts
Confirmed: 2026-12-19 · 5c4a3d726449

> People who bought a product can give it 1 to 5 stars and write a few words.

### Details
- The link for it comes by email, 7 days after the order (see Order email).
- No name stands beside a review.

## Sold out
<!-- id: sold-out -->

Parent: Products
Code: src/products/sold-out/
Built by: Sonnet 5.6 (medium)
E2E: e2e/sold-out.spec.ts
Related: Stock
Confirmed: 2026-12-19 · 4da34275dfbe

> A product that is sold out stays in the shop, but nobody can buy it.

### Details
- The page says “Sold out” when none are left (see Stock).
