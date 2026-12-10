# Subscriptions to virtual capabilities

For a game or mini app, read [ShowSubscriptionBox](https://dev.vk.ru/en/bridge/VKWebAppShowSubscriptionBox)
and the [VK](https://dev.vk.ru/en/api/payments/subscriptions/vk) or
[OK](https://dev.vk.ru/en/api/payments/subscriptions/ok) contract.
Subscriptions to standalone digital content in mini apps follow the
[monetary model](money-payments.md), not automatically virtual value rules.

State benefits, price, billing interval, and trial conditions if offered.
On the server, persist the owner, plan, subscription instance identifier, and
confirmed state. A product SKU and subscription instance are different entities.

Follow subscription processing rules:

- **VK and OK do not send a callback for every recurring renewal.** Do not base access on waiting for another notification or add a period on each redelivery. Choose state reconciliation and periodic benefits according to the platform contract.
- **In VK, `active` with `cancel_reason` does not mean immediate loss of access.** A canceled subscription remains valid until the paid period ends. Pressing Cancel alone is no reason to revoke paid features.
- **In OK, `create` and `resume` create a new subscription.** Do not copy VK restoration semantics or show unsupported actions.

Repeated notifications must not grant a bonus or extend access again. Process
later events for the same subscription even when `subscription_id` is known.
Persist subscription status, grants, and handler response atomically.
Return the saved response for a repeated notification.

Check signup, form refusal, notification duplication/races, auto-renewal
cancellation, paid-period end, and resumption for the chosen platform.
Restore state on reopening and backend restart. Missing recurring-renewal
callbacks alone must not disable the subscription.

`payments-check.mjs` checks one-time quantitative VK purchases, not these transitions.
Run project server code with test storage and use the platform's test mode.
