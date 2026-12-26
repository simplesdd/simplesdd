# Specs

One row per spec, spec groups too. Use the exact title, the spec file name and the main code paths. Write `-` if there is no code yet.

`Built by` is the model and the effort that last changed the code. `E2E` is the end-to-end test that covers the spec. Write `-` if there is none.

| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Shopping | shopping.md | src/shopping/ | - | - |
| Search | shopping.md | src/shopping/search/ | Sonnet 5.6 (medium) | e2e/search.spec.ts |
| Cart | shopping.md | src/shopping/cart/ | Sonnet 5.6 (medium) | e2e/cart.spec.ts |
| Pay | shopping.md | src/shopping/pay/ | Opus 5.6 (high) | e2e/pay.spec.ts |
| Order email | shopping.md | src/shopping/email/ | Sonnet 5.6 (medium) | e2e/email.spec.ts |
| Delivery | shopping.md | src/shopping/delivery/ | Sonnet 5.6 (medium) | e2e/delivery.spec.ts |
| Return | shopping.md | src/shopping/return/ | Opus 5.6 (high) | - |
