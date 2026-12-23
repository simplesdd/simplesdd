# Hair Salon

An online booking app of one small hair salon, built by vibe coding. It has more spec items than [Pet Store](../pet-store/), so the map in the dashboard shows how they belong together.

**Four spec groups.** [Booking a visit](simplesdd/specs/booking.md#booking-a-visit), [Paying](simplesdd/specs/paying.md#paying), [Staying in touch](simplesdd/specs/messages.md#staying-in-touch) and [Running the day](simplesdd/specs/day.md#running-the-day). [Opening hours](simplesdd/specs/opening-hours.md) and [Staff sign-in](simplesdd/specs/sign-in.md) stand alone.

**Three visuals.** [Who can do what](simplesdd/visuals/who-can-do-what.md), [what a visit costs](simplesdd/visuals/visit-cost.md), also when it is cancelled, and [what happens when a time becomes free](simplesdd/visuals/free-again.md). One click confirms a visual and every spec it explains.

**What you cannot see in the app.** The [architecture](simplesdd/ARCHITECTURE.md) says where the app runs, what is kept, who can get in and what the other companies cost.

**Your rules and past choices.** Four [rules](simplesdd/CONSTITUTION.md) hold in the whole app. Three [decisions](simplesdd/decisions/INDEX.md) say what was tried and dropped.

This example holds no code of the app. To open its dashboard from the repository root, run

```sh
node bin/simplesdd.mjs dashboard --dir examples/salon
```
