# Architecture

## Where the app runs
<!-- id: where-the-app-runs -->

> The app runs on one rented server. The server and the nightly copy cost about 15 € a month. When the server stops, nobody can book online and the day calendar does not open.

### Details
- The price was looked up in December 2026.
- A new version of the app is online about 3 minutes after the agent sends it.

## What is kept
<!-- id: what-is-kept -->

> Visits, reviews, names and phone numbers stand in one database on the server. A copy is made every night: if the server breaks, the visits booked after the last copy are lost. The app never keeps card numbers.

### Chosen by the agent
- A client’s name and phone number are deleted 2 years after the last visit.

### Details
- The copy goes to a second server and stays there for 30 days.
- It is made at 3:00 by `ops/backup.sh`.

## Who can get in
<!-- id: who-can-get-in -->

> Everybody can see the prices and the free times. A client opens a visit with the private link from the text message. In the app, only staff can see the phone numbers of clients (see Staff sign-in).

### Chosen by the agent
- The link has no password. Whoever has it can move or cancel the visit.

## Payments and messages
<!-- id: payments-and-messages -->

> One company takes the card payments, for about 0.40 € each, and another sends the text messages, for about 0.05 € each. When the payment company is down, nobody can book online. When the message company is down, booking works, but no messages go out.

### Details
- The payment company gets the card number. The message company gets the phone number and the text:

```text
client → app → payment company → bank account of the salon
app → message company → phone of the client
```

- When the message company is down, staff cannot sign in. Those who are already signed in still see the day calendar.
- The prices were looked up in December 2026.
