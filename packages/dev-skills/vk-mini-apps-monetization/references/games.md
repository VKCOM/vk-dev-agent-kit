# VK or OK game monetization

For publication in the catalog, a game must use at least one platform monetization
method: ads or virtual purchases with VK votes or OK currency.
Sell virtual game value only for votes/OK currency. Do not use monetary payments,
VK Pay, or external payment forms for it.

## Choose a suitable mechanic

Check existing ad calls and purchases. Find balance-changing and progress-saving
functions. Identify what the player gets for viewing or purchasing.
Ask the developer for missing prices, reward amounts, or backend access.

Place offers where players need the item or bonus: extra moves when they run out,
for example. Before tapping, the player must understand the benefit and price.
Choose prices, rewards, and additional limits with the game economy in mind.

Payment or ads must not be the only way to continue playing. At first launch,
the player must have a full starting supply sufficient to begin. This applies
to an existing lives/energy mechanic; adding one for monetization is unnecessary.

## Integrate the selected feature

- **Ads:** read the [ad workflow](ads.md). Choose the format and display timing.
  For rewarded ads, show the bonus offer and grant it after successful viewing.
  If ads change pause or sound, restore their previous state.
- **One-time purchases:** read [virtual purchases](virtual-goods.md).
  Add the product to the shop and server catalog. Handle the payment notification
  and persist the purchase. For recurring payments, read [subscriptions](subscriptions.md).

Grant the item only after server confirmation of payment. Closing the payment
window does not confirm fulfillment. While processing, show a pending state;
after confirmation, load updated balances or items from the server.

## Check granting and continued play

After a paid purchase or successful rewarded ad, grant the promised value once.
Check the balance/item after signing in again. Cancellation, unavailable ads, or
platform errors must not grant value. On save failure, first check the write result
in the actual backend or VK Storage; do not require another ad view for an earned reward.

Check repeated taps, repeated sign-in, normal game rewards, and continued play
after declining ads or payment. For purchases, also check duplicate and concurrent
notifications, backend restart, and refunds under the payment workflow.

## Check platform settings

Registration in the [payout dashboard](https://cashout.vk.com/), required offers,
and approvals are needed. For purchases, check notification URL, API version,
and testers. Before moderation approval and game catalog publication, ads and
payments work in test mode. Local mocks do not verify these settings.
