# Specs

One row per spec, spec groups too. Use the exact title, the spec file name and the main code paths. Write `-` if there is no code yet.

`Built by` is the model and the effort that last changed the code. `E2E` is the end-to-end test that covers the spec. Write `-` if there is none.

| Feature | Spec | Code | Built by | E2E |
| :--- | :--- | :--- | :--- | :--- |
| Booking a visit | booking.md | src/booking/ | - | - |
| Free times | booking.md | src/booking/times/ | Fable 5.2 (high) | e2e/free-times.spec.ts |
| Book a visit | booking.md | src/booking/new/ | Fable 5.2 (high) | e2e/book.spec.ts |
| Move a visit | booking.md | src/booking/move/ | Sonnet 5.5 (medium) | e2e/move.spec.ts |
| Cancel a visit | booking.md | src/booking/cancel/ | Sonnet 5.5 (medium) | e2e/cancel.spec.ts |
| Paying | paying.md | src/prices/, src/payments/ | - | - |
| Prices | paying.md | src/prices/ | Haiku 5.5 (low) | - |
| Deposit | paying.md | src/payments/ | Fable 5.2 (high) | e2e/deposit.spec.ts |
| Refunds | paying.md | src/payments/ | Fable 5.2 (high) | e2e/refunds.spec.ts |
| Staying in touch | messages.md | src/messages/, src/reviews/ | - | - |
| Waiting list | messages.md | src/messages/waiting/ | Fable 5.2 (high) | e2e/waiting-list.spec.ts |
| Reminders | messages.md | src/messages/ | Sonnet 5.5 (medium) | e2e/reminders.spec.ts |
| Reviews | messages.md | src/reviews/ | Sonnet 5.5 (medium) | - |
| Running the day | day.md | src/calendar/ | - | - |
| Days off | day.md | src/calendar/days-off/ | Sonnet 5.5 (medium) | e2e/days-off.spec.ts |
| Day calendar | day.md | src/calendar/ | Sonnet 5.5 (high) | e2e/calendar.spec.ts |
| Walk-in clients | day.md | src/calendar/walk-in/ | Haiku 5.5 (medium) | - |
| Opening hours | opening-hours.md | src/calendar/hours/ | Haiku 5.5 (low) | - |
| Staff sign-in | sign-in.md | src/staff/ | Fable 5.2 (high) | e2e/sign-in.spec.ts |
