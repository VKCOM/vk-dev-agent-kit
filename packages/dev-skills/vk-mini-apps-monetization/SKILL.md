---
name: vk-mini-apps-monetization
description: >-
  Use when integrating, changing, or reviewing monetization in VK and OK games
  and mini apps. Covers platform ads, virtual purchases and subscriptions, and
  monetary payments for digital and physical goods in mini apps. Also apply to
  ad display, payment, reward granting, and purchase persistence errors.
---

# VK Mini Apps Monetization

Complete the developer's requested monetization flow.
For review-only requests, do not change source code.

For reading pages and searching dev.vk.ru documentation, strongly prefer the connected VK Dev MCP.

Handle the monetization model, ads, payment, and persisted fulfillment. If the task
also changes startup, lifecycle, or other SDK features, use `vk-mini-apps-sdk-integration`
for that part when available. Each package works independently. Use one suitable
check per flow: the NativeAds mock covers the ad's Bridge call, and the payment
helper covers the server callback; check UI separately.

For sign-in and access to balances, orders, and purchases, use `vk-mini-apps-launch-security`
when available. Payment callback signatures and launch signatures are different
checks; user authentication does not replace notification verification.

For a clear platform-side ad/payment bug or useful feature request, suggest
reporting it. When available, use `vk-mini-apps-platform-feedback` to prepare the report;
fix fulfillment errors in project code within this task.

## Locate the installed skill's files

Resolve this file's `references/`, `scripts/`, and `assets/` paths relative to the
folder containing the `SKILL.md` you read. Establish its actual path first.
For `.agents/skills/vk-mini-apps-monetization/SKILL.md`, for example,
`references/games.md` points to `.agents/skills/vk-mini-apps-monetization/references/games.md`.
Resolve links within a reference relative to that reference's folder.
Use the installed helper's actual path in commands and imports. Before declaring
a file missing, check its full path inside the skill folder.

## Identify the app type

Identify the [app type](https://dev.vk.ru/en/general/app-types) and read the
matching instructions:

- For games, read [game monetization](references/games.md).
- For mini apps, read [mini app monetization](references/mini-apps.md).

Read only your app's profile. Open technical references through the selected flow's links.

Do not change the stack, existing monetization methods, prices, or reward amounts
unless required by the task. List other discovered issues separately.

## Shared implementation conditions

After Bridge initialization, check method support through `bridge.supportsAsync`;
`bridge.supports` is deprecated. Read relevant articles from the
[Bridge catalog](https://dev.vk.ru/en/bridge/overview) and check the project's SDK
version. Technical method support does not override rules for selling the chosen value.

Keep payment keys and product prices on the server. Before reading a balance,
order, or purchased content, verify ownership through project server authentication.
Do not trust an unverified user ID supplied by the browser.

Track purchases, access rights, and paid-resource balances on the server.
Ordinary game progress and settings may use VK Storage or a backend; do not add a
custom backend solely for such progress. Load saved data on restart and on another
device. UI state and localStorage are insufficient. Change server balances through
the project's API and load updated data into the interface. If the backend is
unavailable, identify which fulfillment or verification work could not be completed.

## Checks and result

In tests, call application functions that handle ad viewing, purchases, and
payment notifications. Mock VK Bridge or provider responses; project code must
perform granting, fulfillment, and persistence. Relevant checks are listed in
the selected flow's reference.

- **For NativeAds**, use [scripts/ads/ads-mock.mjs](scripts/ads/ads-mock.mjs) when needed.
  Read [checks and connection example](references/ads.md).
  The mock replaces Bridge responses; check granting and persistence in the project.
- **For repeatable resources bought with VK votes** — coins, consumables, attempts —
  first read [virtual purchases](references/virtual-goods.md), then
  [quantity-check.md](references/quantity-check.md). For callback and storage checks,
  use [scripts/payments/payments-check.mjs](scripts/payments/payments-check.mjs).
  For monetary payments, one-time rights, subscriptions, and OK, use project tests:
  this helper does not apply.

Save and run checks for the chosen flow. Reuse suitable project tests and mocks;
if coverage is missing, connect the applicable helper to project code.
Calling the ad mock directly or using its `--demo` does not test granting.
Do not repeat the same scenarios with different helpers or through both CLI and API.
If a check cannot run, report the reason and `not_verified`.

Report changes, commands and check results, and remaining platform settings.
For server payments, include ready-to-use dashboard values and server environment
settings. Distinguish local checks, public callback connectivity, and a purchase
in the target client.
Distinguish `pass`, `fail`, `not_applicable`, `not_verified`, and recommendations.
Local checks do not establish real ad impressions, charges, revenue, or a moderation decision.
