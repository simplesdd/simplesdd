# Pet Store

The main idea, [Shopping for pet food](simplesdd/specs/catalog.md#shopping-for-pet-food), is a short summary. Three specs hold the details: [Store pickup](simplesdd/specs/orders.md#store-pickup), [Pet food filters](simplesdd/specs/catalog.md#pet-food-filters) and [Low stock alerts](simplesdd/specs/catalog.md#low-stock-alerts).

**In chat.** “Let shoppers reserve dog food for 48 hours.” You try it with the last bag and see that walk-in shoppers can’t buy it for two days.

**Back in chat.** “Make it 24 hours and show the pickup deadline.” Your agent updates Store pickup and keeps [the reasons for both choices](simplesdd/decisions/orders.md).

**Later.** You work on stock alerts. The next day, confirm Store pickup in the dashboard. If the spec changes again, the next dashboard shows what changed since you confirmed it.

**Architecture.** The shop, pickup page and alerts use [one stock count](simplesdd/ARCHITECTURE.md#shared-stock). You can confirm this topic separately from the pickup spec.

**Your rules.** Type `simplesdd-constitution` in chat to review the [store rules](simplesdd/CONSTITUTION.md). You choose whether to keep a rule like “Never sell more bags than the store has in stock.”

**In the index.** [Each row](simplesdd/specs/INDEX.md) names the AI model that built the part and its end-to-end test. Low stock alerts has no such test yet.

This example contains only Markdown. To open its dashboard from the repository root, run

```sh
node bin/simplesdd.mjs dashboard --dir examples/pet-store
```
