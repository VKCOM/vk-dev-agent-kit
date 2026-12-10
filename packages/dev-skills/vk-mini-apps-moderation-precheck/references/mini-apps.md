# Mini apps

Read general sections and applicable conditions in 4–5 of the
[rules](https://dev.vk.ru/en/mini-apps-rules). Identify the service's goal, audience,
and user outcome. For personal utilities, promotional services, stores, and
mass-market services, check an appropriate distribution method. Apply catalog
conditions when catalog publication is the goal; explicitly identify unknown goals.
Open [service moderation](https://dev.vk.ru/en/mini-apps/catalog/moderation),
[first steps](https://dev.vk.ru/en/mini-apps/getting-started), and
[creation advice](https://dev.vk.ru/en/mini-apps/catalog/advice).
Distinguish app hosting from catalog selection. For personal/educational utilities,
check the submission goal itself; for promotions, limited geography, or events,
consider distribution outside the catalog.

## Check a complete flow

Follow a new user's path from launch to the promised result, then return to the
service. Compare the UI with backend/Storage data: a submitted form, saved document,
placed order, or available feature must actually exist. Cancellation and errors
must not destroy input or require unnecessary registration. For existing service
accounts, check that linkage has an understandable purpose; do not substitute
VK ID for launch parameters. Use `vk-mini-apps-launch-security` when available.
If the main feature depends on a community, check the [plugin profile](plugins.md).

## Check monetization and stores

When available, use `vk-mini-apps-monetization` for model choice and fulfillment checks.
Read section 5 and [code review](code-review.md). Classify value by purpose.
Internal virtual features use votes/OK currency; digital and physical goods use
monetary flows with client restrictions. Do not combine money with votes/OK
currency or ads. Social/promotional services may not require monetization;
otherwise flag its absence before moderation and agree on a model with the developer.

For digital/physical goods or services, read [market rules](https://dev.vk.ru/en/market-rules),
including prohibited goods and delivery territory. Check the catalog, search, item
pages, product ads, seller contacts, payment/service, delivery, and refund terms.
Follow the path to a test order; compare item, quantity, total, fees, and allowed
payment method. Do not classify a purely virtual in-app purchase as a store.

Under sections 2–3, check stability, platforms, support, content, and UI. For a
catalog candidate, also check 4.1: completed in-app functionality, no test content,
redirects away, or signs of incompleteness. Do not declare cloning or rights
violations based only on a similar genre/idea.

Perform conditional checks for data, content, social mechanics, notifications,
and special integrations using the shared code instructions. Do not skip them
just because the service's main function works.
