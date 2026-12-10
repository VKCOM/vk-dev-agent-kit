# VK or OK mini app monetization

Identify what users buy or receive for watching an ad. Choose an allowed
monetization method and implement delivery of the item, bonus, or service.

## Identify the value and payment method

Find the product catalog, checkout screen, ad calls, and persistence code.
Check VK/OK platform and target clients. Value type depends on its purpose,
not the label “PRO”, “subscription”, or rendering inside a WebView.
When unsure, read the [glossary](https://dev.vk.ru/en/mini-apps/glossary).

| What the user receives | Model and workflow |
| --- | --- |
| Internal resources or improvements to the service itself, such as ad removal | VK votes or OK currency: [virtual purchase](virtual-goods.md) |
| Recurring access to such virtual capabilities | Votes/OK currency: [virtual subscription](subscriptions.md) |
| Standalone digital content, such as an ebook or webinar | Money: [monetary sale](money-payments.md), subject to client restrictions |
| Physical-world goods or services, such as food delivery | Money: [monetary sale](money-payments.md) |

Social or promotional apps may have no monetization. If a mini app falls outside
these categories and is being prepared for moderation, flag missing monetization
as a problem. Choose a suitable model with the developer; do not add payments or
ads beyond the task's scope.

Do not combine monetary payments with votes/OK currency or ad monetization in
one mini app. Ads and virtual purchases may be combined. If the requested method
is incompatible with an existing one, explain why and propose a model change;
do not remove an existing payment method as part of an unrelated task.

## Integrate the selected flow

For ads, read the [ad workflow](ads.md). Displays must not interrupt data entry
or interfere with service use. For rewarded ads, state the reward before viewing.

For purchases, read only the selected payment workflow from the table.
After payment confirmation, grant the resource, unlock the purchased feature,
or hand the paid order to fulfillment. Check owner access and delivery.
For delivery or services, distinguish “paid” from “fulfilled”.

If confirmation is delayed, show a pending state and restore the order state.
Delay does not mean failure or require another payment.

## Check purchases and platform settings

Check success, cancellation/error, repeated taps, delays, and repeated sign-in.
For payments, check notification signatures and details, duplicate and concurrent
delivery, backend restart, and refunds. Errors or cancellation must not block
the app's main feature or delete entered data.

Ads and virtual purchases require [payout dashboard](https://cashout.vk.com/)
registration and relevant approval. For monetary payments, check seller onboarding
and provider settings; for digital/physical goods, check the
[market rules](https://dev.vk.ru/en/market-rules).
Mini app approval and catalog inclusion are different conditions;
do not require placement in the game catalog.
