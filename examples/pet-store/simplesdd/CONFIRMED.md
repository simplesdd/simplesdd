# Confirmed

The words that you confirmed, with the date. The dashboard writes this file when you click Confirm. Do not edit it: what is true now stands in the specs.

## Shopping
<!-- specs: shopping · check: 2f1f78bbdd2a -->

Confirmed: 2026-12-18

> People buy food and toys for their pet.

## Search
<!-- specs: search · check: 728cef014d30 -->

Confirmed: 2026-12-18

> People can search for food and toys by name.
>
> ### Details
> - Big and small letters make no difference.
> - When nothing matches, the page says “Nothing found”.

## Cart
<!-- specs: cart · check: dbc328c0026a -->

Confirmed: 2026-12-18

> People can put things in the cart and take them out.
>
> ### Details
> - The buttons + and – change the number of each thing.
> - The cart stays full when people close the browser.

## Order email
<!-- specs: order-email · check: 980c5f2cd8c0 -->

Confirmed: 2026-12-18

> People get an email when their order is on its way.
>
> ### Details
> - The email says what is in the order and on which day it comes.

## Return
<!-- specs: return · check: 23196b21b7ba -->

Confirmed: 2026-12-27

> People can send an order back within 30 days.
>
> ### Chosen by the agent
> - People pay for sending it back.
> - Opened food cannot be sent back.
>
> ### Details
> - The 30 days start on the day when the order comes.
> - The money goes back to the same card.

## Products
<!-- specs: products · check: ba7a99a5b8b3 -->

Confirmed: 2026-12-19

> People see what the shop sells, with photos and prices.

## Product page
<!-- specs: product-page · check: c685451303b7 -->

Confirmed: 2026-12-19

> Each product has its own page with photos, the price and what is inside.
>
> ### Details
> - One button puts it in the cart (see Cart).
> - Food shows for which pet and age it is.

## Photos
<!-- specs: photos · check: 4d9e49aa6f9e -->

Confirmed: 2026-12-19

> People can make each photo bigger.
>
> ### Details
> - On a phone two fingers work too.

## Filter
<!-- specs: filter · check: f872b01ccbf4 -->

Confirmed: 2026-12-19

> People can show only things for dogs, cats, birds or fish.
>
> ### Details
> - It also works on the results of a search (see Search).

## Reviews
<!-- specs: reviews · check: 5c4a3d726449 -->

Confirmed: 2026-12-19

> People who bought a product can give it 1 to 5 stars and write a few words.
>
> ### Details
> - The link for it comes by email, 7 days after the order (see Order email).
> - No name stands beside a review.

## Sold out
<!-- specs: sold-out · check: 4da34275dfbe -->

Confirmed: 2026-12-19

> A product that is sold out stays in the shop, but nobody can buy it.
>
> ### Details
> - The page says “Sold out” when none are left (see Stock).

## Offers
<!-- specs: offers · check: 50cfac0b178f -->

Confirmed: 2026-12-22

> People can pay less, or give something to a friend.

## Discount code
<!-- specs: discount-code · check: d1d45975a8e1 -->

Confirmed: 2026-12-22

> People can type a code and pay less.
>
> ### Details
> - One order takes one code.
> - The new price shows before people pay (see Pay).

## Gift card
<!-- specs: gift-card · check: d0dfca019375 -->

Confirmed: 2026-12-22

> People can buy a gift card for 10, 25 or 50 €. It comes by email.
>
> ### Details
> - People pay with it in the shop (see Pay).
> - What is left stays on the card.

## Order again
<!-- specs: order-again · check: 83e455385419 -->

Confirmed: 2026-12-22

> People can order the same things again with one click.
>
> ### Details
> - The button stands in the email about the order (see Order email).

## Newsletter
<!-- specs: newsletter · check: 74b603ca7701 -->

Confirmed: 2026-12-22

> People who want it get one email a month with new offers.
>
> ### Details
> - The shop asks only for the email address.
> - Each email has a link that stops it.

## Help
<!-- specs: help · check: 5e0c0162572f -->

Confirmed: 2026-12-22

> People find an answer by themselves, at any time.

## Order status
<!-- specs: order-status · check: 883baaad924b -->

Confirmed: 2026-12-22

> People can see where their order is now.
>
> ### Details
> - They type the number of the order and their email address.
> - The page shows the day when it comes (see Delivery).

## Food guide
<!-- specs: food-guide · check: af4d0d8588ed -->

Confirmed: 2026-12-22

> People answer 3 questions about their pet and see the right food.
>
> ### Details
> - The questions are about the kind of pet, its age and its weight.
> - The answers are not saved.
> - The result opens as a filter (see Filter).

## Questions
<!-- specs: questions · check: 0209ba7ebc40 -->

Confirmed: 2026-12-22

> One page answers the questions that people ask most.
>
> ### Details
> - The first one is how to send an order back (see Return).

## Contact
<!-- specs: contact · check: 10b65e5d1c8f -->

Confirmed: 2026-12-22

> People can write to the shop and get an answer by email in one day.
>
> ### Details
> - A photo can go with the message.

## Running the shop
<!-- specs: running-the-shop · check: a037813384dc -->

Confirmed: 2026-12-23

> The owner does all the work of the shop on one page.

## Owner login
<!-- specs: owner-login · check: 42c55bad3bb6 -->

Confirmed: 2026-12-23

> Only the owner can log in.
>
> ### Details
> - The login goes through GitHub.

## New product
<!-- specs: new-product · check: 2938f570eca0 -->

Confirmed: 2026-12-23

> The owner can add a product with photos and a price.
>
> ### Details
> - People see it right away (see Product page).

## Stock
<!-- specs: stock · check: 02a51e412bff -->

Confirmed: 2026-12-23

> The shop counts how many of each product are left.
>
> ### Details
> - Each paid order takes its products out of the stock (see Pay).

## Low stock email
<!-- specs: low-stock-email · check: f150af509251 -->

Confirmed: 2026-12-23

> The owner gets an email when only 5 of a product are left.
>
> ### Details
> - One email a day holds all such products.

## Order list
<!-- specs: order-list · check: 134ec0530f08 -->

Confirmed: 2026-12-23

> The owner sees all orders, the newest first, and marks each one as sent.
>
> ### Details
> - The mark sends the email to the buyer (see Order email).

## Refund
<!-- specs: refund · check: 257ed46ba959 -->

Confirmed: 2026-12-23

> The owner can give the money back with one click.
>
> ### Details
> - It is for orders that came back (see Return).

## Sales
<!-- specs: sales · check: b17ddbe07291 -->

Confirmed: 2026-12-23

> The owner sees how much the shop sold in each month.
>
> ### Details
> - Orders that came back do not count.

## Where the app runs
<!-- architecture: where-the-app-runs · check: f8d923173e90 -->

Confirmed: 2026-12-23

> The app runs on Azure Static Web Apps, on the Free plan. When Azure has a problem, nobody can shop.
>
> ### Details
> - The plan allows 100 GB of traffic a month. Above that, the app stops. The limit was looked up in December 2026.
> - A new version goes online through GitHub, a few minutes after each change.

## Tech stack
<!-- architecture: tech-stack · check: 2a633c57d514 -->

Confirmed: 2026-12-23

> The app uses React and TypeScript for the pages, Azure Functions for the server and Azure Cosmos DB for the data. All of it is free today.
>
> ### Details
> - Azure Functions come with the Free plan of Azure Static Web Apps.
> - Playwright runs the tests.
> - The exact versions stand in `package.json`.

## What is saved
<!-- architecture: what-is-saved · check: e8ae8e6d5d8e -->

Confirmed: 2026-12-23

> Orders, names, addresses and email addresses are saved in Azure Cosmos DB, on the free tier. Only the owner can log in and see them. If something breaks, the owner can bring back the data from any moment of the last 7 days.
>
> ### Details
> - The owner logs in with GitHub. Everybody else shops without an account.
> - Products, reviews and gift cards are saved there too. Each photo is made smaller first.
> - The free tier holds 25 GB. The limit was looked up in December 2026.
> - The data is in the Netherlands.
> - Azure makes the copy by itself.

## Other companies
<!-- architecture: other-companies · check: bcb75550e932 -->

Confirmed: 2026-12-23

> Stripe takes the card payments and keeps a small part of each one. Resend sends the emails, on its free plan. Microsoft keeps the saved data on Azure (see What is saved).
>
> ### Details
> - The app never sees the card number.
> - Stripe keeps 1.5 % and 0.25 € of a payment with a standard card from the EU. Some other cards cost more. It has no monthly price.
> - The free plan of Resend sends 100 emails a day.
> - The prices and limits were looked up in December 2026.
> - When Stripe does not work, nobody can pay. When Resend does not work, the order comes without an email.
> - When GitHub does not work, the owner cannot log in, and no new version goes online. People can still shop.
> - The owner made the accounts at Azure, GitHub, Stripe and Resend by hand. Never delete one of them.
> - The path of a payment:
>
> ```text
> people → Stripe → bank of the owner
> ```
