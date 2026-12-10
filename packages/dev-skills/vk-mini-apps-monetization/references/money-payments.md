# Monetary payments in mini apps

These instructions apply only to mini apps selling digital or physical goods
and services for money. For game items and improvements to the service's own
features, use [virtual purchases](virtual-goods.md).
Read [selling goods](https://dev.vk.ru/en/mini-apps/monetization/payments),
[rules 5.3–5.4](https://dev.vk.ru/en/mini-apps-rules), and
[market rules](https://dev.vk.ru/en/market-rules).

## Check client and payment method

- Digital value for money is sold on VK's desktop and mobile websites. VK iOS/Android apps must not offer this payment or redirect to it, except for separately agreed exceptions. Check the item page, catalog, direct route, and other entry points: hiding one button is insufficient.
- Physical value is allowed on supported platforms. Check provider compatibility separately; VK Pay is unavailable in OK.
- Preserve a suitable existing provider. Read [authorized payment methods](https://dev.vk.ru/en/authorized-payments): external providers need the license required by the rules. Do not use SMS payments. Check digital-content subscription sales separately under 5.4.3; do not declare all subscription models prohibited.

## Confirm payment and handle the order

For VK Pay, read [setup](https://dev.vk.ru/en/pay/getting-started),
[OpenPayForm](https://dev.vk.ru/en/bridge/VKWebAppOpenPayForm), and their links to
confirmation for the seller type. For other providers, use their official contract.
Vote-payment parameters and signatures do not apply here.

Use orders and prices from the server catalog. Confirm payment according to the
provider contract: verify a server notification or query status through its API.
Check seller, order, amount, and currency. A browser payment form response does
not establish that an order is paid and fulfilled. Persist payment confirmation
and fulfillment atomically. Duplicate or concurrent notifications must not grant
items twice or create a second delivery order. A refund applies to a particular
order and must not cancel the user's other purchases.

For digital goods, check owner access to full content. Send paid physical goods
or services into the existing order processing workflow. Do not mark delivery
or service completion immediately after payment. The quantitative
`payments-check.mjs` uses a different protocol; use the selected provider's test environment.

Check client restrictions at every payment entry point. Check refusal, errors,
delayed confirmation, invalid signatures or amounts, repeated notifications,
and order restoration after restart. For server notification confirmation,
simulate a storage failure and check the endpoint's final response against the
provider contract. After storage recovers, redelivery must finish fulfillment
without duplicates. Separately test a purchase through the application function:
a form response without server confirmation must not unlock access or report
completion; after confirmation, the item remains accessible to its owner after
repeated sign-in. Preserve the project's pending-state display and UI structure.
For the selected goods, check category eligibility, seller information, support,
payment, delivery/service fulfillment, and refunds. If the mini app uses paid
access or subscriptions to digital value, provide a trial period. Refusing payment
must not block the app's main feature. Ask the developer for commercial details.
