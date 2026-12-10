# Test application features with Bridge responses

[bridge-simulator.mjs](../scripts/bridge-simulator.mjs) replaces VK Bridge in a
test. Application code calls send as usual, while the test decides which response
to return and when to emit an event. This tests refusal, delays, and errors without
performing the action in real VK/OK.

After changing a Bridge call or event handler's behavior, save and run a test of
that feature. Preserve suitable project tests and mocks; use bridge-simulator
when a controllable replacement is needed. It is unnecessary for styling-only or
build-only tasks. A NativeAds mock already checks the relevant Bridge call; no
second bridge-simulator test is needed for the same flow.
For creation/migration, an initialization test is required: Init first, success,
result:false, error, and no response.

## How to connect it

1. Find the application function called by the relevant button. Locate its Bridge import or the argument through which it receives Bridge.
2. In the test, create `new BridgeSimulator(...)` and pass simulator.bridge instead of normal Bridge. For direct package imports, mock the package with the test framework before importing the application function. Preserve other exports if the code needs them.
3. Call the application function. Wait for its call through waitForCall and check the supplied parameters.
4. Return a response through call.resolve or an error through call.reject. Use emit for incoming events.
5. Read application state or DOM and check the result. Finally call assertComplete, then dispose in finally.

The replacement must apply only in tests. Calling simulator.bridge.send directly
tests the helper, not the application's button. If waitForCall receives no call,
check the import and mock connection. Do not substitute constants for reading
application state. If the test cannot be connected or run, report the reason and
not_verified.

For a button, read component state or DOM; for a stateless function, read its
return value. Do not compute the expected status in a test wrapper instead of
reading the application. Check the UI through the project's tools.

## Connection example

Take `method`, `params`, and `response` from the method article; derive
`expectedState` from the expected application outcome. Replace `createApp`,
`performAction`, `readState`, and `dispose` with project functions. Save the check
in its test framework.

```js
import assert from 'node:assert/strict';
import { BridgeSimulator } from '../.agents/skills/vk-mini-apps-sdk-integration/scripts/bridge-simulator.mjs';

const simulator = new BridgeSimulator({ support: { [method]: true } });
const app = createApp({ bridge: simulator.bridge });

try {
  const pending = Promise.resolve().then(() => app.performAction());

  pending.catch(() => {});

  const call = await simulator.waitForCall(method);

  assert.deepEqual(call.params, params);
  call.resolve(response);
  await pending;

  assert.deepEqual(await app.readState(), expectedState);
  simulator.assertComplete();
} finally {
  await app.dispose();
  simulator.dispose();
}
```

The `createBridgeSimulator(options)` export remains available for existing tests:
it creates a class instance and returns the previous frozen interface.

Application code calls the method; the test only receives and answers that call.
If `waitForCall` receives nothing, check the import and Bridge replacement mechanism.

## Check no response

Distinguish the application's timeout from the test's own time limit. Set the
simulator's `responseTimeoutMs` above the application timeout, and bound the test
wait as well. Start the action and obtain `call` through waitForCall, but do not
resolve/reject yet. Wait for the application's own timeout and check its state:
waiting has ended, success is not claimed, and user data is preserved.

After these assertions, finish the test request with `call.resolve(response)`
using a documented response. Let application handlers finish and check that the
late response follows application rules without losing new data. Then call
assertComplete and cleanup. This response finishes the test transport; it does
not replace the earlier no-response check.

Do not treat waiting for the simulator's `responseTimeoutMs` as a successful
outcome: it indicates a stalled test and remains an assertComplete error.
Do not suppress assertComplete errors.

## Check late responses

If data can change during a request, delay the response through waitForCall:

1. Start loading, change data through a user action, then return the original response. Check that new input is preserved or merged by explicit application rules.
2. Start saving version A, then change data to B and save again. With queued writes, B may not call send yet; do not wait for the second request before completing A.
3. Confirm only A. Check current data B and the message: B is not yet confirmed. Then receive and finish write B; only then may B be marked saved.

Read actual application data and status. Repeat applicable response forms from
the article and SDK types; one success shape does not cover the others.

## Test commands

| Command | Purpose |
| --- | --- |
| new BridgeSimulator({ support: { [METHOD]: true } }) | Creates a simulator with an explicitly declared method and support-check response |
| waitForCall(METHOD) | Waits for an application call; returns parameters and resolve/reject functions |
| call.resolve(data) / call.reject(error) | Returns a response or error for a specific request |
| emit(type, data) | Calls application subscribers with { detail: { type, data } } |
| setSupport / setSupportError | Configures lack of support or a support-check error |
| getCalls / getLog | Shows calls, responses, and events for diagnosis |
| assertComplete / dispose | Checks unfinished requests and errors, then clears timers and subscriptions |

Set support according to the test variant; the simulator does not discover real
client capabilities. For lack of support or check errors, use setSupport/setSupportError.
Prepare other SDK exports through the project's tools.

Responses and events are independent: emit('...Result', data) does not finish
send; use call.resolve or call.reject. Start the application function before
waitForCall and await its completion after required responses/events. Handle a
possible action Promise rejection immediately to avoid an unhandled rejection.

The default wait for a request or response is 1000 ms. For slower tests, set
bounded responseTimeoutMs/waitTimeoutMs. Unknown methods, calls with support false,
and timeouts remain check errors even if application code catches them.

The helper works in Node.js 18+ and browsers with structuredClone. A pass confirms
handling of the specified test responses. Check live clients, dashboard settings,
and real publication separately.
