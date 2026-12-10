# Source code and production build

Read sections 1–2 and applicable 4–5 of the
[rules](https://dev.vk.ru/en/mini-apps-rules). Find client/server entry points,
build and deployment configuration, and dependencies. Check the entire active
path: a correct function that nobody calls does not establish app behavior.
Use `vk-mini-apps-sdk-integration` for SDKs, navigation, storage, and hosting when available;
otherwise check against the public articles linked here.

## Trace the implementation

| Area | Find and check |
| --- | --- |
| Startup | Bridge setup and `VKWebAppInit` as the first call before API requests and lengthy loading. Check startup within 30 seconds, success, `result:false`, errors, and no response. Another platform's external API must not block VK startup. |
| Bridge and VK API | Collect methods actually used, including wrappers. Find them in the [Bridge catalog](https://dev.vk.ru/en/bridge/overview) or [VK API](https://dev.vk.ru/en/method) and read the articles. For OK, use [its API](https://dev.vk.ru/en/ok/development/api). Check parameters, response shapes, SDK version, token type, permissions, limits, product type, and VK/OK/client support. For Bridge, check `supportsAsync`; `supports` is deprecated. Do not treat incoming events as callable methods. |
| Navigation | Find screen transitions, Back, modals, and link parsing. Check SPA behavior, cold launch from a link, malformed URLs, and fragment changes in an open app. Account for [client cache](https://dev.vk.ru/en/mini-apps/development/cache) and [VKWebAppChangeFragment](https://dev.vk.ru/en/bridge/VKWebAppChangeFragment); do not force replacement of a working router. |
| External navigation | Collect links from UI, cross-promotion of own projects, and social features. Check actual destinations after redirects: VK → VK resource, OK → OK resource. The main function must work inside the app; verify exceptions such as support against product-specific rules. |
| Progress | Find progress writes, confirmation, and loading through VK Storage/backend. Check a new instance without localStorage, another user, and another device. Late reads must not overwrite new data; late writes must not roll progress back. Save errors must not look successful. |
| Authentication and authorization | Trace users from [launch verification](https://dev.vk.ru/en/development/launch/launch-params-sign) to every sensitive API and its consumers. Check the expected app, server session/signature verification and JWT expiry, user/object/community substitution, missing permissions, restoration, and account changes. Browser IDs and hidden buttons do not establish authorization. |
| Data and keys | Inspect client imports, build variables, final bundles, responses, and logs for private keys and server tokens. Values in client build environment variables are user-accessible. Do not copy secrets into reports; identify the leak location and need for owner replacement. |
| Input and server | Under 1.2.3–1.2.7, find handling for untrusted input, repeated operations, request limits, file uploads, private file access, and user content output. Check available handlers and configuration; string searches or disconnected middleware are insufficient. |
| Ads and purchases | Find offers, display conditions, catalog/prices, payment confirmation, fulfillment, and persistence. Trace success, cancellation, error, delay, retries, and restart. Check actual balances/access: a Bridge response alone does not establish a server purchase. |

For authentication, server authorization, and keys, use `vk-mini-apps-launch-security` when
available. Otherwise read [launch parameters](https://dev.vk.ru/en/development/launch/launch-params)
and signature verification linked above. For OK, read its
[launch contract](https://dev.vk.ru/en/ok/development/launch-parameters):
VK signature verification does not verify OK launch.

For monetization models, ads, payment, and fulfillment, use `vk-mini-apps-monetization` when
available. Otherwise read applicable section 5 and method/provider articles:
5.1–5.2 for games, 5.1–5.4 according to value type for services and plugins.
Check service/store conditions through the [mini app profile](mini-apps.md).
Payment notification signatures and user authentication are separate checks.

## Check shared conditional features

Apply these rows to any product type when the feature exists.

| Feature | Open and check |
| --- | --- |
| User data | Under 1.1, identify data actually obtained, transferred, and stored, its recipients and purposes. Check applicable notice, consent, and documentation requirements; test refusal where applicable. Under 1.1.10, check stopping processing and deleting applicable data/accounts, including data derived from VK profiles. Leaving the app does not establish deletion. |
| Permissions, social features, notifications | Read 1.1 and 2.6–2.7. Check first launch, offers, refusal, and repeated sign-in; request timing/frequency, allowed rewards, no coercion, and disabling notifications. Find server-side sending when present. Do not message real users for testing. |
| User content | Read 2.5. With test data, check publication, agreement to terms, reporting, and deletion/blocking. Find involvement of responsible moderators; one automated filter does not establish the entire process. Do not credit actual response times without evidence. |
| Contests, age-restricted content, third-party materials | Under 2.1 and 2.4, check visible terms, labeling, support, and developer details. Find evidence of rights and approvals in available materials; lack of access does not mean lack of rights. |
| VK Messenger, Bonus Program | If claimed, read sections 4.4 or 6. For chat, check participant membership and data isolation; for the program, available approvals, load checks, and server events. Do not turn administrative decisions and legal guarantees in sections 7–8 into properties supposedly proven by running UI. |

Sending launch parameters to the app's backend for signature verification and
authentication alone does not justify requiring a separate consent screen. Identify
recipients and purposes; a different domain alone does not imply a third party.
Assess additional collection, third-party transfers, and new purposes separately.

Under 1.1.2–1.1.5, verify selected documents and actual notice/acceptance, including
platform flows. A policy file alone does not prove acceptance; a missing in-app
dialog alone does not prove a violation. Mark missing evidence `not_verified`;
refer unresolved legal grounds and deadline compliance to the owner.

## Check build delivery and environment

- Identify actual hosting: own hosting, VK hosting, or another service. Compare
  deployed app URLs with declared-client settings in VK/OK. Open through the platform
  and verify the required version loads. `vk.ru/app…` opens the VK container;
  on Web it loads the configured app URL in an iframe. Check CSS, chunks, fonts,
  and images at the actual hosting URL.
- For VK hosting, read [documentation](https://dev.vk.ru/en/mini-apps/development/hosting/overview)
  and [configuration](https://dev.vk.ru/en/mini-apps/development/hosting/config-file).
  For other hosting, check its settings and existing deployment workflow;
  vk-miniapps-deploy is not mandatory.
- Check HTTPS, redirects, `X-Frame-Options`, and CSP `frame-ancestors` for target
  VK/OK. CORS does not permit iframe embedding. Blocking localhost embedding alone
  does not prove VK/OK blocking; check the target container.
- Check frontend, backend, and critical dependency availability from Russia.
  Distinguish bundled npm dependencies from external browser downloads: inspect
  actual requests. Success from another network does not establish Russian access.
  Assess load readiness using available data without loading a live service.
  Treat restricted mobile connectivity as an operational risk, not a separate
  moderation requirement.
- If choosing hosting or progress remains browser-only, consider VK static hosting
  and VK Storage. Preserve suitable existing hosting/backend; do not require a
  custom backend solely for ordinary progress.
- Check release contents: backend/secrets are not published as static files,
  test sign-in is disabled in production, and test data/debug consoles are absent.
  Inspect project debugging facilities; do not use VK Tunnel as supported hosting.
- In the available dashboard, check URLs, type, platforms, documents, design,
  testers, payout dashboard, and provider notification settings. For native iOS,
  check [access conditions](https://dev.vk.ru/en/mini-apps/moderation-for-ios),
  Company Name, and available development mode/test group. Administrator access
  before moderation does not establish user access, which requires relevant
  approval. Website-builder services are not allowed in native iOS.
  List unavailable settings separately.

## Confirm behavior

Run project functions with test data and mock external boundaries. Check first
launch in a clean browser context, repeated sign-in, refusal/error/timeout, lack
of support, a short network interruption, and recovery. Verify declared clients
on available devices and networks; browser incognito mode does not replace them.
For writes and payments, check retries and persistence; for sign-in, access to
other users' data. Use isolated test records.

Take a save with history and settings. Change data, save, and sign in again.
Compare the expected change and preservation of other data; checking only a new
profile or one changed field does not establish preservation of prior data.

For asynchronous features, test applicable sequences: start A → start B → response B
→ response A, then reverse response order; start action → cancel or Back → late response.
Completing an old operation must not overwrite new data, unlock a newer operation,
or reopen a closed dialog. Compare outcomes with feature rules: closing UI does
not always cancel an already submitted write.

In the browser, follow UI actions through results and inspect console/network.
On hiding, check actual audio stop and restoration of prior settings without
duplicates; repeat with ads if they affect lifecycle. Check game timer policy
against mechanics; do not stop energy recovery timers merely for the test.
Without backend access, check the client path but leave server results
`not_verified`. A helper demo does not test the application.

For failures, use [debugging](https://dev.vk.ru/en/mini-apps/development/debugging):
appropriate project tools, Eruda, or remote Android debugging. Save console/network
errors and relevant evidence: HAR, screenshot, or screencast with reproduction
steps. Remove tokens and personal data before delivery. A specific debugger is
not a moderation condition.
