# Friends

## Friends
<!-- id: friends -->

Code: src/friends/

> People choose who can write to them.

## Find a friend
<!-- id: find-a-friend -->

Parent: Friends
Code: src/friends/find/
Built by: Sonnet 5.5 (medium)
E2E: e2e/find.spec.ts

> People find a friend by phone number.

### Details
- The whole number is needed. A part of it finds nobody.

## Add a friend
<!-- id: add-a-friend -->

Parent: Friends
Code: src/friends/add/
Built by: Haiku 5.5 (medium)
E2E: e2e/add.spec.ts

> One person sends a request. When the other one says yes, they are friends.

### Chosen by the agent
- A request without an answer goes away after 30 days.

## Remove a friend
<!-- id: remove-a-friend -->

Parent: Friends
Code: src/friends/remove/
Built by: Haiku 5.5 (low)
Related: Send a message

> People can remove a friend. The old messages stay, but the two can no longer write to each other (see Send a message).

### Chosen by the agent
- The other person gets no message about it.

## Block
<!-- id: block -->

Parent: Friends
Code: src/friends/block/
Built by: Fable 5.2 (high)
E2E: e2e/block.spec.ts
Related: Send a message

> People can block anybody. The blocked person cannot write to them (see Send a message).

### Chosen by the agent
- The blocked person gets no message about it.

### Details
- The blocked person cannot see their profile photo. Everybody else can.
- The blocked person cannot send them a request.
- People can unblock a person at any time.
