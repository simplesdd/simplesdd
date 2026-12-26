# Pet Store

A small online shop with food and toys for pets, built by vibe coding. Everybody has bought something online, so its specs are easy to read.

**Two spec groups.** [Shopping](simplesdd/specs/shopping.md#shopping) says how people find and buy things. [Orders](simplesdd/specs/orders.md#orders) says what comes after that.

**One visual.** [One order, day by day](simplesdd/visuals/one-order.md) is a table. One click confirms it and the two specs it explains.

**What you cannot see in the app.** The [architecture](simplesdd/ARCHITECTURE.md) says where the app runs, what is saved, who can log in and which other companies help.

**Constitution and decisions.** The [constitution](simplesdd/CONSTITUTION.md) has three rules for the whole app. Two [decisions](simplesdd/decisions/INDEX.md) say what was tried and dropped.

This example holds no code of the app. To open its dashboard from the repository root, run

```sh
node bin/simplesdd.mjs dashboard --dir examples/pet-store
```
