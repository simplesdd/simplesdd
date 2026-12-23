# Specs

One row per spec, spec groups too. Use the exact title, the spec file name and the main code paths. Write `-` if there is no code yet.

`Built by` is the model and the effort that last changed the code. `E2E` is the end-to-end test that covers the spec. Write `-` if there is none.

| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Friends | friends.md | src/friends/ | - | - |
| Find a friend | friends.md | src/friends/find/ | Sonnet 5.5 (medium) | e2e/find.spec.ts |
| Add a friend | friends.md | src/friends/add/ | Haiku 5.5 (medium) | e2e/add.spec.ts |
| Remove a friend | friends.md | src/friends/remove/ | Haiku 5.5 (low) | - |
| Block | friends.md | src/friends/block/ | Fable 5.2 (high) | e2e/block.spec.ts |
| Chats | chats.md | src/chats/ | - | - |
| Send a message | chats.md | src/chats/message/ | Fable 5.2 (high) | e2e/message.spec.ts |
| Send a photo | chats.md | src/chats/photo/ | Sonnet 5.5 (medium) | e2e/photo.spec.ts |
| Sound | chats.md | src/chats/sound/ | Sonnet 5.5 (medium) | - |
| Mute | chats.md | src/chats/sound/ | Sonnet 5.5 (low) | e2e/mute.spec.ts |
