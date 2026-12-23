# Architecture

## Where the app runs
<!-- id: where-the-app-runs -->

> The app runs on Azure, on the Basic plan, for 12 euros a month. When Azure has a problem, nobody can send a message.

### Details
- The nightly copy costs less than 1 euro a month more.
- The prices were looked up in December 2026.
- People get the app and each new version from the App Store or Google Play.

## What is kept
<!-- id: what-is-kept -->

> Messages, photos, names and phone numbers are kept on Azure. A copy is made every night: if something breaks, the messages sent after the last copy are lost.

### Chosen by the agent
- When somebody deletes their account, their name, number and profile photo are deleted after 30 days. Their messages stay.

### Details
- The data stands in the Netherlands.
- The copy goes to a second place on Azure and stays there for 30 days. So a deleted name can stand there for 30 days more.
- It is made at 3:00 by `ops/backup.sh`.

## Who can get in
<!-- id: who-can-get-in -->

> People join with their phone number. A code comes by SMS, so nobody can join with the number of somebody else.

### Details
- On a new phone, people ask for a new code.

## Who can read the messages
<!-- id: who-can-read-the-messages -->

> In the app, only the two people in a chat see its messages. The owner of the app can read them on Azure.

### Details
- Nobody else can sign in to this Azure account.

## Other companies
<!-- id: other-companies -->

> Microsoft keeps everything on Azure (see What is kept). Apple and Google wake the phone when a message comes (see Sound): they see that a message came, but not its text. A company for SMS sends the codes and sees the phone numbers: one code costs about 5 cents.

### Details
- When Apple or Google does not work, the phone makes no sound. The message is there when the friend opens the app.
- When the company for SMS does not work, nobody can join or change to a new phone. Everybody else can write as usual.
- The price was looked up in December 2026.
- The way of a message that wakes the phone:

```text
Azure → Apple or Google → phone of the friend
```
