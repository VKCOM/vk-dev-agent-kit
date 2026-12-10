# Integrate ads and check the outcome

Read setup for [games](https://dev.vk.ru/en/games/monetization/ad/implementation)
or [mini apps](https://dev.vk.ru/en/mini-apps/monetization/ad/implementation)
and [rules 5.1](https://dev.vk.ru/en/mini-apps-rules).

Use the platform's ad network. Third-party advertising is allowed only under an
applicable exception in rules 5.1; do not add it as a routine replacement.

## Choose format and timing

- Do not show media ads at launch or during onboarding. A timer after Init, remounting, or returning to a screen does not itself authorize a display.
- Interstitials are allowed during explicit loading, such as a level or new service result. Do not show them consecutively or more than once in 30 seconds. Apply the limit across all entry points; preserve a stricter existing limit.
- Rewarded ads are initiated by users for an explicit bonus, at most one display per action. Rewards remain inside the app and cannot be withdrawn or converted into money or physical value. Similar value must be available through product interaction; ad viewing must not become its primary acquisition mechanic.
- For banners, read the separate [game](https://dev.vk.ru/en/games/monetization/ad/banners) or [mini app](https://dev.vk.ru/en/mini-apps/monetization/ad/banners) contract. Do not place banners in onboarding, cover controls, or cause accidental taps. The NativeAds mock does not emulate banners. [VKWebAppCheckBannerAd](https://dev.vk.ru/en/bridge/VKWebAppCheckBannerAd) checks whether an already opened banner is displayed, not whether an ad is available for a future display. Do not use its `result: false` to prevent the first `VKWebAppShowBannerAd` call; check method support through `supportsAsync`.

## Grant rewarded ad value

Read [CheckNativeAds](https://dev.vk.ru/en/bridge/VKWebAppCheckNativeAds) and
[ShowNativeAds](https://dev.vk.ru/en/bridge/VKWebAppShowNativeAds).
Check material readiness before showing the rewarded button. Grant a reward only
after `result: true` from ShowNativeAds with `ad_format: 'reward'`.
Successful preparation, a `false` display result, an error, or an application
timeout does not confirm viewing. The interstitial interval is not a general rewarded limit.

After successful viewing, grant the promised bonus through the project's balance
or access function, then persist it. Prevent repeated button actions until granting
and saving finish, including while supportsAsync is pending.

With backend granting, a failed request may still have persisted the reward.
If the result is unknown, query it through the project API. Retry granting only
through an operation protected on the server against duplicate fulfillment, such
as by reusing the same grant identifier. A retry must not create a new reward.
Bound automatic attempts by count and time, delay between them, and use the
project's retry mechanism. An endless request loop is unacceptable.
After attempts are exhausted, show that granting is unconfirmed and preserve a
way to recover it without another view.

If the API cannot determine the outcome and retry safely, do not retry
automatically; state what needs to be added on the server. For ordinary progress
in VK Storage, save confirmed state through project functions; check an unknown
write result by reading first.

For every format, check that users return to the game or service without losing
progress or entered data. If pause or audio changed, restore previous values.
Check that an ad-removal purchase applies to every display function.

## Test application code with the NativeAds mock

Existing tests with a controllable ad mock are suitable if they cover the listed
outcomes, retries, and persistence. Use the example below when coverage is absent;
a second mock is unnecessary for an already checked flow.

[ads-mock.mjs](../scripts/ads/ads-mock.mjs) is a dependency-free ES module for
Node.js 18+ and browsers with `structuredClone`. Create `new AdsMock(...)` in the
test and pass `mock.bridge` to the application's ad function. For Init and other
methods, use project test dependencies. The mock records calls but does not grant
rewards, deduplicate actions, or enforce frequency limits.

The example assumes `createGame`, `createStorage`, `prepareRewardAd`, and
`watchAdForCoins`. Replace imports and calls with existing project functions.
The example installation is `.agents/skills/vk-mini-apps-monetization`; use your agent's path.
Save as `test/rewarded.test.mjs` and run `node --test test/rewarded.test.mjs`.

```js
import assert from 'node:assert/strict';
import { AdsMock } from '../.agents/skills/vk-mini-apps-monetization/scripts/ads/ads-mock.mjs';
import { createGame } from '../src/game.mjs';
import { createStorage } from '../src/storage.mjs';

const values = new Map();
const storage = createStorage({
  getItem: (key) => values.get(key) ?? null,
  setItem: (key, value) => values.set(key, value),
});
const mock = new AdsMock({ scenario: 'pending' });
const game = await createGame({ storage, bridge: mock.bridge });
const reward = 100;
const running = [];

try {
  await game.prepareRewardAd();
  const before = game.getState().coins;
  running.push(Promise.allSettled([
    game.watchAdForCoins(),
    game.watchAdForCoins(),
  ]));

  await mock.waitForPendingShow();
  running.push(Promise.allSettled([game.watchAdForCoins()]));
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(mock.getShowCalls('reward').length, 1);
  assert.equal(game.getState().coins, before);

  mock.completeNextShow('success');
  const outcomes = (await Promise.all(running)).flat();
  for (const outcome of outcomes) {
    assert.equal(outcome.status, 'fulfilled', outcome.reason?.message);
  }
  assert.equal(game.getState().coins, before + reward);

  const reopened = await createGame({ storage, bridge: mock.bridge });
  assert.equal(reopened.getState().coins, before + reward);
} finally {
  mock.dispose();
  await Promise.all(running);
}
```

`createAdsMock(options)` remains available for existing tests and returns the
previous frozen interface. Both exports are in `scripts/ads/ads-mock.mjs`.

The first two actions run consecutively without await, checking the lock before
supportsAsync responds. The third checks repeats during display.
`100` is an example reward; use the project's amount. Set a balance that can grow
by the full reward without hitting a cap, or the test may miss absent granting.
Map replaces only external storage in this test; project functions perform granting
and persistence. For server projects, connect the test backend and read saved
balances through the project API. A test Map does not replace server storage in
the application. `waitForPendingShow()` waits for a display call, not completed
viewing; its default is one second, configurable with `{ timeoutMs }`.

With a fresh mock, check `unavailable` and `check-error` — no display or reward;
`not-shown` and `show-error` — no reward; `unsupported` — the main feature works;
`success` — one persisted reward. Users can continue after ad refusal.

Separately mock backend responses: rejection before writing, lost response after
writing, and prolonged unavailability. Check no duplicate reward, bounded recovery
attempts, and no new viewing required for an earned bonus. The NativeAds mock does
not emulate these failures.

`completeNextShow` finishes one pending request with `success`, `not-shown`, or
`show-error`. `setScenario` changes future calls. `dispose` rejects unfinished
displays/waits. `getShowCalls` counts attempts; viewing outcomes are visible after
completion. `getCalls` contains `send` calls.

For intervals, pass `now: () => testClock.now()` and separately mock the application's
clock. The mock records `requestedAt`/`completedAt` but does not enforce display
frequency. Check startup, onboarding, remounting, and different interstitial entry
points. Advance test clocks instead of waiting 30 real seconds or looping live ads.

`node scripts/ads/ads-mock.mjs --demo pending` from the skill folder tests only the
mock. SDK events, WebView, and platform error codes are not emulated.
For live displays, separately check payout dashboard, approval, and target clients:
games leave test mode through catalog publication; mini apps through review.
