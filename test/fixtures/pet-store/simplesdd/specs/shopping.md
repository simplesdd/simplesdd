# Shopping for pet food

## Shopping for pet food
<!-- id: shopping -->

Code: src/catalog/, src/pickup/

> Shoppers can get the right food for their pet.

## Pet food filters
<!-- id: pet-food-filters -->

Parent: Shopping for pet food
Code: src/catalog/
Built by: Sonnet 5.5 (medium)
E2E: e2e/filters.spec.ts

> Shoppers can show only dog food or cat food. Clearing the filter shows all food.

### Chosen by the agent
- Food that is out of stock stays on the list, marked “Sold out”.

### Details
- The buttons All, Dogs and Cats stand above the food list. One is on at a time.
- The list starts on All.

## Store pickup
<!-- id: store-pickup -->

Parent: Shopping for pet food
Code: src/pickup/
Built by: Fable 5.2 (high)
E2E: e2e/pickup.spec.ts

> Shoppers can reserve a bag of food for free. The store holds it for 24 hours. A bag that nobody collects goes back on sale.

### Chosen by the agent
- A shopper can reserve one bag at a time.
- Shoppers must leave a phone number.

### Details
- Food that is out of stock cannot be reserved.
- The store uses the phone number only for that order.
- Shoppers see the pickup deadline in the store’s local time.
