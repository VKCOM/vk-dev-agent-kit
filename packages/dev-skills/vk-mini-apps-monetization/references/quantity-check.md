# Check repeatable VK resource purchases

[payments-check.mjs](../scripts/payments/payments-check.mjs) sends signed test
notifications to a project handler and reads item quantity from test storage.
For repeatable resources bought with VK votes, use this helper if project tests
do not already cover the scenarios. Node.js 18+, no dependencies or VK requests.
It covers VK protocol 5.132 and repeatable quantitative items: coins, consumables,
or internal attempts. Access rights, subscriptions, monetary payments, and OK
need different checks.

Eight steps: invalid signature → catalog → purchase → duplicate → concurrent first
deliveries of another order → refund → duplicate refund → refund second order.
The callback response and actual quantity are checked. With `critical: false`,
one retry is possible; a persistent temporary error produces `not_verified`.

## Connect one adapter to the existing backend

Copy the [template](../assets/payments-adapter.mjs) to the project's
`test/payments-adapter.mjs`. The example uses `createStore(file)`,
`store.read() → { player: { coins } }`, and
`handlePayment(decodedParameters, context) → JSON`. Adapt imports and calls;
do not rewrite the backend to match the example.

- Pass the same `secret` to the helper and payment notification handler.
- Create test storage once before `export default`. `sendNotification` and `readQuantity` must use the same user, item, and storage.
- `sendNotification(parameters)` receives decoded fields with `sig` and returns the handler's JSON response. For HTTP, use POST `application/x-www-form-urlencoded`, `new URLSearchParams(parameters)`, and `await response.json()`. Set a timeout. The signature is computed before URL encoding.
- `readQuantity()` reads the persisted integer quantity. Do not return an expected constant or callback response field, or create fresh storage on every call.

Set a separate test key in `VK_PAYMENT_TEST_SECRET` for the adapter and backend.
Run the CLI from the project root. This path assumes installation in `.agents/skills`;
replace it if the skill is installed elsewhere:

```sh
node .agents/skills/vk-mini-apps-monetization/scripts/payments/payments-check.mjs --adapter ./test/payments-adapter.mjs
```

Instead of CLI, save an API test with the same adapter as `test/payments.test.mjs`:

```js
import assert from 'node:assert/strict';
import test from 'node:test';
import adapter from './payments-adapter.mjs';
import { PaymentsChecker } from '../.agents/skills/vk-mini-apps-monetization/scripts/payments/payments-check.mjs';

test('resource fulfillment, retries, and refunds', async () => {
  const checker = new PaymentsChecker(adapter);

  const report = await checker.check();

  assert.equal(report.status, 'pass', JSON.stringify(report, null, 2));
});
```

Run the test:

```sh
node --test test/payments.test.mjs
```

Choose CLI or API testing; do not run both for the same checks. Both use one adapter
default export. Expect `status: 'pass'` and eight steps. A new template process
creates new storage; a persistent HTTP backend needs fresh `orderId` and
`orderId + 1` values for each run. Both orders must be valid for the product.
Do not change expected fulfillment to make results green: inspect the response,
stage, and state.

`checkVkPurchases(options)` is also exported from the new path; it creates
`PaymentsChecker` and calls `check()`.

Use separate test keys and storage. The helper sends only `_test` notifications.
After all eight checks, quantity returns to its initial value and order records
remain; stopping on error does not guarantee complete grant cleanup.

`pass` means the listed checks passed; `fail` means an incorrect response or quantity;
`not_verified` means the response/state could not be obtained. Separately check
wrong amounts, another app or recipient, test/live order isolation, and restart.
The helper does not check the payment window, UI fulfillment delays, a real DB,
or charges. Afterwards, check the purchase through the app following the
[payment workflow](virtual-goods.md): pending server confirmation, receiving the
item, and purchase restoration after repeated sign-in.
