# Architecture

## Where the app runs
<!-- id: where-the-app-runs -->

> The app runs on Azure Static Web Apps, on the Free plan. The plan allows 100 GB of traffic a month: above that, the app stops. When Azure has a problem, nobody can send a message.

### Details
- The limit was looked up in December 2026.
- People open the app in the browser of their phone and can put it on the home screen.
- A new version goes online through GitHub, a few minutes after each change.

## What is saved
<!-- id: what-is-saved -->

> Messages, photos, names and phone numbers are saved in Azure Cosmos DB, on the free tier. If something breaks, the owner can bring back any moment of the last 7 days.

### Chosen by the agent
- When somebody deletes their account, their name, number and profile photo are deleted after 30 days. Their messages stay.

### Details
- The free tier holds 25 GB.
- The data is in the Netherlands.
- Azure makes the copy by itself. A deleted name can stay in this copy for 7 more days.

## Who can log in
<!-- id: who-can-log-in -->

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

> Microsoft keeps everything on Azure (see What is saved). Apple and Google wake the phone when a message comes (see Sound): they see that a message came, but not its text. Twilio sends the codes by SMS and sees the phone numbers: one code costs about 6 cents.

### Details
- When Apple or Google does not work, the phone makes no sound. The message is there when the friend opens the app.
- When Twilio does not work, nobody can join or change to a new phone. Everybody else can write as usual.
- The price was looked up in December 2026.
- How a message wakes the phone:

```text
Azure → Apple or Google → phone of the friend
```
