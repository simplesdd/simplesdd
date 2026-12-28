# Chats

## Chats
<!-- id: chats -->

Code: src/chats/

> Friends write to each other.

## Send a message
<!-- id: send-a-message -->

Parent: Chats
Code: src/chats/message/
Built by: Fable 5.2 (high)
E2E: e2e/message.spec.ts

> People can write only to their friends.

### Details
- A blue mark shows that the friend has read the message.
- Without internet the message waits on the phone and is sent later.

## Send a photo
<!-- id: send-a-photo -->

Parent: Chats
Code: src/chats/photo/
Built by: Sonnet 5.5 (medium)
E2E: e2e/photo.spec.ts

> People can send photos only to their friends.

### Chosen by the agent
- The app makes big photos smaller before it sends them.

### Details
- The photo comes from the phone, or people take a new one.

## Sound
<!-- id: sound -->

Parent: Chats
Code: src/chats/sound/
Built by: Sonnet 5.5 (medium)
Related: Mute

> The phone makes a sound when a message comes, but not in a muted chat (see Mute). At night, from 22:00 to 7:00, it stays quiet.

## Mute
<!-- id: mute -->

Parent: Chats
Code: src/chats/sound/
Built by: Sonnet 5.5 (low)
E2E: e2e/mute.spec.ts

> People can mute a chat. Its messages still come, but without a sound (see Sound).

### Chosen by the agent
- The sound comes back after 8 hours.
