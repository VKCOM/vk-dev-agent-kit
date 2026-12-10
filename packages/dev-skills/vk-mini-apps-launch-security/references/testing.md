# Authentication and authorization checks

Call project handlers and read their data. Mock VK Bridge and external APIs, but
do not replace the authentication under test with a ready-made user.
Testing one cryptographic function does not test route protection.
Check whose data is actually read or saved after sign-in. Derive response stub
shapes from the server handler and its DTO.

## Choose checks for the change

| Change | Check |
| --- | --- |
| Launch-parameter sign-in | Valid request; no signature; invalid signature; user substitution; another app; duplicate keys; valid signature A with unsigned alias B — rejection or A's data |
| Parser | Empty values, Unicode, `%`, `+`, `&`, `=`, and a new `vk_` field; signature verification and handler use the same values |
| Authentication lifetime | Expired parameters and future time beyond the project's tolerance; sign-in after restoration |
| Personal data | User A cannot read or change B's data through an ID in a URL or request body |
| Session/JWT | No session; forged or expired session; JWT A with current account B; same-player restoration; old sign-in response after logout or new sign-in |
| Community | Allowed role; unauthorized user; no community; role and community substitution; role revoked during an active session; current rights unavailable — deny the administrative action |
| Permissions | Refusal; partial grant; empty response; error; unsupported method |
| CreateHash | Data, time, and user substitution; operation rules; retry without duplicate fulfillment |

A rejected request must not return private data or change state. Also check a
valid request; otherwise a handler that always rejects could appear secure.

## VK launch parameter helper

[launch-security-check.mjs](../scripts/launch-security-check.mjs) signs test
parameters and checks requests to one handler. Use it if suitable project tests
are absent. It does not install server authentication or verify JWTs, CreateHash,
access to other users' objects, or roles.

Node.js 18+ is required. Run against a local handler with a fictional key and test
storage. Configure server authentication with the same key and app ID.
Do not use the test key in production.

Project tests provide parameters and key; the helper creates signatures and
forged variants. It does not contact VK servers. Application handlers are called
through the supplied `request`: locally through `inject` or over HTTP with `fetch`.

The adapter sends query to the handler before authentication verification and
reads its actual storage. For a server with `inject`, for example:

```js
import { LaunchSecurityChecker } from '/path-to-skill/scripts/launch-security-check.mjs';

// app and store are project instances configured with the test key and app ID.
const checker = new LaunchSecurityChecker({
  secret: 'local-test-secret',
  expectedPrincipal: 'player-1', // Test account ID linked to VK 456.
  params: {
    vk_app_id: '123',
    vk_user_id: '456',
    vk_ts: String(Math.floor(Date.now() / 1000)),
    vk_access_token_settings: '',
  },
  request: async ({ query }) => {
    const response = await app.inject({
      method: 'POST',
      url: '/api/progress',
      headers: { authorization: `Bearer ${query}` },
      payload: { level: 2 },
    });
    return { status: response.statusCode, principal: response.json().user?.id };
  },
  observe: async () => store.readAllProgress(),
});
const results = await checker.check();
console.log(results);
```

Replace the import, route, authentication transport, and data reads with yours.
The `checkLaunchSecurity(options)` export remains for existing adapters; it creates
a checker and calls `check()` with the same checks.
`request` returns `{ status, principal }`; `principal` is the actual selected
player's ID from the response or application data. `expectedPrincipal` is the
expected test account ID, which may differ from the VK ID. Replace `user.id` in
the example with the real source; do not return the expected constant instead.
`observe` returns a cloneable snapshot of protected data, including possible
writes to other users. A constant does not check for unchanged storage.
Use one store for the entire run.

For a valid request, the helper expects HTTP 2xx and the correct player. Adding
unsigned aliases or a fragment may produce rejection or the same player.
Rejection expects 400, 401, 403, 404, or 422 and an unchanged data snapshot.
Errors, timeouts, or HTTP 5xx abort the check. Each call has a default 2-second
limit; change it with `timeoutMs`. For an HTTP adapter, pass the received `signal`
to `fetch`.

If sign-in exchanges launch data for a session, pass each query through real
sign-in, then call the target method with that session. Do not reuse the positive
test's session in negative cases. Check the session itself separately.

Save and run the test, for example `node --test test/launch-security.test.mjs`.
Expect 10 `pass` results. Also check response data, the positive request's actual
write, and applicable rows in the table above. A helper self-check does not count
as an application test.

Mark unavailable backend, client, or settings checks `not_verified`.
