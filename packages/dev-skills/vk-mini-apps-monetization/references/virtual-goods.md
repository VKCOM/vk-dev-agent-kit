# Virtual purchases: resources or rights

Use for one-time purchases of resources and features in a game or mini app. Read
[ShowOrderBox](https://dev.vk.ru/en/bridge/VKWebAppShowOrderBox) and the relevant
platform's payment implementation: [VK](https://dev.vk.ru/en/api/payments/virtual-goods/vk)
or [OK](https://dev.vk.ru/en/api/payments/virtual-goods/ok).
Take callback parameters, signatures, and responses from
[VK](https://dev.vk.ru/en/api/payments/notifications/vk) or
[OK](https://dev.vk.ru/en/api/payments/notifications/ok) notifications; do not mix protocols.
Read the article for each server payment request you implement: for VK,
[get_item](https://dev.vk.ru/en/api/payments/notifications/get-item) and
[order_status_change](https://dev.vk.ru/en/api/payments/notifications/order-status-change).
Check required fields and responses for that request type and supported format.

Find the server catalog, payment notification handler, and purchase persistence.
Check how the interface loads updated balances or products. Verify notification
signature, app, recipient, product, amount, and allowed status. Linked VK and OK
apps have different IDs; validate the expected app ID for the platform and request
type. Keep catalogs and keys on the server. Persist fulfillment and the order
atomically; duplicate or concurrent notifications must not grant the item again.
Payment signatures differ from launch-parameter signatures. Scope order storage and lookup by platform,
app, and test/live mode: IDs may collide. Test notifications must not change live
data. Do not treat votes and OK currency as interchangeable: check each platform's price.

Simulate a temporary storage failure while handling a payment notification.
Check the endpoint's final response against the platform contract: return success
after persistence, and the protocol's temporary error for a transient failure.
Use the project's existing error handling. After storage recovers, redelivery
of the same order must complete fulfillment once.

The payment form may return `success` before the server handles its notification.
Read client specifics in ShowOrderBox. After the form closes, request order status
and balance from the server. On delayed notification or request errors, show a
pending state; this order does not require payment again. Do not replace an
unavailable purchase method with an external payment form, bot payment, or a
redirect to another client to pay for virtual value.

| Purchase | Check in application code and storage |
| --- | --- |
| Repeatable resource | One increase by the server catalog amount, including a race between first notifications |
| One-time right | The purchased feature remains available to its owner after reopening |
| Refund | Revoke the specific order's grant once; preserve access obtained another way |

For rights, account for already purchased state when showing offers. For ad removal,
check all ad entry points: a persisted flag with continuing ads does not complete
the purchase. If needed, use the same [NativeAds mock](../scripts/ads/ads-mock.mjs)
to observe calls. Choose refund handling for spent resources according to game/service rules.

For repeatable resources bought with VK votes — coins, consumables, attempts —
read [payment helper checks](quantity-check.md). If existing tests do not cover
these scenarios, create an adapter to project notification handlers and storage,
run `payments-check.mjs`, and inspect its report. For nonrepeatable rights, OK,
and [subscriptions](subscriptions.md), check project server code against their
contracts. Also check invalid signatures/amounts/recipients and UI during delays.
Extend project tests where coverage is missing: valid requests for the configured
API version, test/live isolation, and late confirmation after a status-request
timeout and reopening. For new or changed HTTP handlers, check the method,
parameter encoding, signature verification, and protocol response through HTTP,
including extra fields and special characters in values.

The helper checks server fulfillment. Separately test a purchase through the
existing application function: a successful form response without server
confirmation must neither grant the item nor report purchase completion.
Then process server confirmation, load updated data into the app, and check the
item after repeated sign-in. Preserve the project's pending-state display and UI structure.

## Connection and diagnostics

Read payment and key settings for the selected product:

- Games: [payments](https://dev.vk.ru/en/games/settings/payments/setting-up) and [keys](https://dev.vk.ru/en/games/settings/development/keys).
- Mini apps: [payments](https://dev.vk.ru/en/mini-apps/settings/payments/setting-up) and [keys](https://dev.vk.ru/en/mini-apps/settings/development/keys).

Match the API version selected under Payments to the handler's supported format.
Provide full callback URLs and HTTP methods mapped to dashboard fields, and name
each required key and its server environment variable. For apps linked through
VK Mini Apps, VK and OK share the secure key; the OK public key is available in
the linked VK app's settings. If the domain is unknown, mark the value to replace;
update URLs after a domain change.
Payment handlers must run at a public HTTPS address; static client hosting alone
does not run them. Check public callback connectivity without charging or granting
value; if unavailable, report `not_verified`.

Follow [test mode](https://dev.vk.ru/en/api/payments/testing) and check testers.
In VK, the tester list determines test payments. Introduce a custom test/live
switch only for a technical need; explain its purpose and distinction from the
platform's mode, preserving test/live data isolation. Virtual purchases require
relevant approvals and the payout dashboard; game catalog inclusion is not a
general mini app condition.

Use the project's logging to add structured payment diagnostics: request and
order identifiers, platform/mode, request type, processing stage, duration, and
result, including protocol errors. Exclude secrets, signatures, full launch
parameters, and raw request bodies. Explain where logs appear and how to enable
verbose output; errors must remain diagnosable without it. Trace one failed
attempt through catalog, confirmation, persistence, and UI refresh. HTTP 200 with
a protocol error is not success; if a callback is missing, check delivery in the
platform log before changing the handler.
