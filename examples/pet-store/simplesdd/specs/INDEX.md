# Specs

One row per spec, including the main idea. Use the exact title, the spec file name and the main code paths. Write `-` if there is no code yet.

`Built by` is the model and the effort that last changed the code. `E2E` is the end-to-end test that covers the spec. Write `-` if there is none.

| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Shopping for pet food | catalog.md | src/catalog/, src/pickup/, src/stock/ | - | - |
| Store pickup | orders.md | src/pickup/ | Fable 5.2 (high) | e2e/pickup.spec.ts |
| Pet food filters | catalog.md | src/catalog/ | Sonnet 5.5 (medium) | e2e/filters.spec.ts |
| Low stock alerts | catalog.md | src/stock/ | Haiku 5.5 (low) | - |
