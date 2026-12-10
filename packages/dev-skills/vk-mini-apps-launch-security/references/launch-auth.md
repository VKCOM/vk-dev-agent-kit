# Launch-parameter authentication

Before editing, read [launch parameters](https://dev.vk.ru/en/development/launch/launch-params)
and [signature verification](https://dev.vk.ru/en/development/launch/launch-params-sign).
For an existing solution, check project code and
[official VK examples](https://github.com/VKCOM/vk-apps-launch-params).

## Connect verification to the server

Choose this entry point's documented contract. Old comments and tests may describe
a different format: preserve required project interfaces, but separate test formats
from production authentication. Do not merge schemes merely for compatibility.
After verification, pass the confirmed identity onward; remove repeated ID
selection from raw parameters. An unsigned alias must not override `vk_user_id`.

- Explicitly send parameters to your backend. Do not use Referer as an authentication source or send launch parameters and tokens to third-party analytics or logs.
- Verify the signature on the server before reading protected data or changing state. Compare `vk_app_id` with server configuration; derive the acting user from verified `vk_user_id`.
- Check parsing and signature verification for empty values, URL encoding, and new `vk_` fields. Do not decode the whole query before splitting pairs. Reject duplicate `sign` and `vk_` keys so parsing and verification cannot choose different values.
- Do not treat arbitrary parameters or the fragment as confirmed by the launch signature. Check access to the object specified in a link or request body.
- Reject protected requests with a missing or invalid signature. Allow test users only in an explicitly separate local environment.

Reuse suitable project authentication. When new server authentication is required,
use the framework's supported authentication/session mechanism or a maintained
library. Do not introduce custom cryptography, token formats, or session management
for VK sign-in.

Preserve an existing server session. Create it only after verifying launch data;
check the session and permissions on every sensitive request. On restoration,
distinguish session validity from matching the current VK player: a successful
response about an old session does not verify a changed platform account.
Find the current identity source and compare it with the session owner. Logout
and new sign-in must prevent application of old asynchronous responses.
Check fields against real server responses; do not add a nonexistent field to a stub.

After signature verification, check launch data freshness using `vk_ts`.
On OK, `vk_ts` may be in milliseconds. Account for its unit when checking freshness;
keep the original value for signature verification. For sign-in, use the project's
age limit, or two hours if none is defined; this is an application
policy, not a VK-mandated limit. Reject future timestamps beyond the project's
clock-skew tolerance. Set server session expiry separately: restoring a cached app
must not create a new session from expired launch data.

An active session does not guarantee current administrator rights. Before every
community administration action, enforce [current server-side permissions](community-access.md).
Deny the action if rights were revoked or cannot be verified.

## Check keys and existing JWTs

Inspect client imports, build variables, API responses, and logs. The app secret
and server tokens must not reach the browser. A client environment variable does
not hide a secret. Treat a leaked key as compromised and tell the owner it needs replacement.

Use JWT only when the project already uses it or a concrete architectural
requirement justifies it. Use a maintained library and read its documentation.
Check signature verification, allowed algorithm, expiry, and token purpose.
Decoding without verification does not authenticate a user. Keep signing secrets off the client.
Do not add JWT in place of an already suitable session.

## If request data needs signing

Read [data authenticity verification](https://dev.vk.ru/en/mini-apps/development/protect-with-signature)
and [VKWebAppCreateHash](https://dev.vk.ru/en/bridge/VKWebAppCreateHash).
Use this mechanism only when needed for the task.

Check the relationship between `payload` and `request_id`, transmission of signing
time, and binding to the user and app. Derive the user from server authentication
and the app ID from server configuration; compare signed data with the operation
being performed. Check support through `supportsAsync`; on error, do not send the
protected operation without verification.

A signature does not establish an honest game score, price, or reward amount:
the client chooses the data to sign. Verify operation rules on the server.
Prevent duplicate fulfillment on retries; the signature alone does not provide
that protection. Do not make ordinary repeated reads single-use.

After editing, perform [handler checks](testing.md).
