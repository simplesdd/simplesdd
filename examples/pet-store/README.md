# Pet Store

The spec group [Shopping for pet food](simplesdd/specs/shopping.md#shopping-for-pet-food) says in one sentence what it is for. Two spec items hold the behaviour: [Pet food filters](simplesdd/specs/shopping.md#pet-food-filters) and [Store pickup](simplesdd/specs/shopping.md#store-pickup). [Low stock alerts](simplesdd/specs/stock.md#low-stock-alerts) is for staff. It stands alone, in its own file.

**In chat.** “Let shoppers reserve pet food for free, for 48 hours.” You try it with the last bag and see that walk-in shoppers can’t buy it for two days.

**Back in chat.** “Make it 24 hours and show the pickup deadline.” Your agent updates Store pickup and keeps [what you tried and why you dropped it](simplesdd/decisions/INDEX.md).

**Chosen by the agent.** You never said how many bags a shopper can reserve. Your agent chose one at a time and lists that on the card of Store pickup. To change it, say so in chat.

**Later.** You work on stock alerts. The next day, confirm Store pickup in the dashboard. If the spec changes again, the next dashboard shows what changed since you confirmed it.

**Architecture.** [Where data is kept](simplesdd/ARCHITECTURE.md#where-data-is-kept) says what you cannot see in the shop: every night a copy is made, and your agent chose to keep it on the same server. [Where the shop runs](simplesdd/ARCHITECTURE.md#where-the-shop-runs) says what the server costs and what no longer works when it is down. You can confirm each topic separately.

**Visual.** [One bag, from reservation to pickup](simplesdd/visuals/one-bag.md) shows in one table how Store pickup and Low stock alerts work together. One click confirms the table and both specs.

**Your rules.** Type `simplesdd-constitution` in chat to review the [store rules](simplesdd/CONSTITUTION.md). You choose whether to keep a rule like “Never sell more bags than the store has in stock.”

**In the index.** [Each row](simplesdd/specs/INDEX.md) names the AI model that built the part and its end-to-end test. Low stock alerts has no such test yet.

This example contains only Markdown. To open its dashboard from the repository root, run

```sh
node bin/simplesdd.mjs dashboard --dir examples/pet-store
```
