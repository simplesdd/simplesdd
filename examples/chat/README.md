# Chat App

A small chat app for friends, built by vibe coding. Everybody knows such an app, so its map in the dashboard is easy to read.

**Two spec groups.** [Friends](simplesdd/specs/friends.md#friends) says who can write to whom. [Chats](simplesdd/specs/chats.md#chats) says what friends can send and when the phone makes a sound.

**Two visuals.** [How two people become friends](simplesdd/visuals/new-friends.md) is a picture, [who can do what](simplesdd/visuals/who-can-do-what.md) a table. One click confirms a visual and every spec it explains.

**What you cannot see in the app.** The [architecture](simplesdd/ARCHITECTURE.md) says where the app runs, what is saved, who can log in, who can read the messages and what other companies see.

**Constitution and decisions.** The [constitution](simplesdd/CONSTITUTION.md) has four rules for the whole app. Two [decisions](simplesdd/decisions/INDEX.md) say what was tried and dropped.

This example holds no code of the app. To open its dashboard from the repository root, run

```sh
node bin/simplesdd.mjs dashboard --dir examples/chat
```
