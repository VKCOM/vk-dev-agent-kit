---
name: vk-mini-apps-sdk-integration
description: >-
  Use when creating or migrating an app to VK/OK, integrating or updating SDKs,
  implementing VK Bridge/VK API features, integrating VKUI and platform
  navigation, or building and deploying to VK hosting.
---

# VK Mini Apps SDK Integration

Choose an existing VK solution and complete the integration through to the user
outcome. For review-only requests, do not change source code.

For reading pages and searching dev.vk.ru documentation, strongly prefer the connected VK Dev MCP.

Handle launch, SDKs, and platform capabilities. For ads and purchases, apply the
relevant monetization rules; when available, use `vk-mini-apps-monetization` for granting
value, payment, and persisting results. One suitable scenario check is enough:
do not duplicate a NativeAds mock with bridge-simulator.

For authentication, server authorization, and migration from another platform,
use `vk-mini-apps-launch-security` when available. Verify the user and data access on the
server; a successful SDK call alone does not establish either.

For a clear platform bug or useful feature request, suggest reporting it to VK
and prepare a draft. When available, use `vk-mini-apps-platform-feedback` to select the
repository or support channel and reporting form.

**VK Bridge connects games, mini apps, and plugins to VK/OK.**
When creating or migrating a project, integrate Bridge or reuse its existing
integration. Send `VKWebAppInit` as the first event, before API calls and lengthy
loading; handle `result: false`, errors, and no response. See setup instructions below.

## Locate the installed skill's files

Resolve `references/` and `scripts/` relative to the `SKILL.md` you read.
For example, `.agents/skills/vk-mini-apps-sdk-integration/references/games.md` is the game
profile in an installed skill. Resolve nested links relative to the reference's
folder. Use the actual installation path in commands and imports. Before claiming
that a file is missing, check its full path inside the skill.

## Read instructions before changing code

Identify the [product type](https://dev.vk.ru/en/general/app-types), target VK/OK
platforms, and Web/Mobile Web/Android/iOS clients. **Open and read one product profile:**

- **Game** — [engine, platform mechanics, and hosting](references/games.md).
- **Mini app** — [service SDK, UI, and navigation](references/mini-apps.md).
- **Community plugin** — [installation, SDK, and community features](references/plugins.md).

Then **read references from every profile row relevant to the request** before
changing code. For a single feature, load only the needed instructions.

- When creating, migrating, or changing SDK setup, read [package setup](references/project-setup.md).
- When preparing deployment, read [hosting](references/hosting.md), including availability from Russia.
- For Bridge calls and events, read [Bridge](references/bridge.md) and [application feature checks](references/testing.md).

Preserve the project's working stack and features; tie proposals to the request.

## Choose a solution for the task

For a new platform feature, search by the user's task in the
[Bridge catalog](https://dev.vk.ru/en/bridge/overview),
[VK API catalog](https://dev.vk.ru/en/method), or relevant package documentation.
During migration, check which browser-code tasks the platform can handle, such
as saving progress. When fixing an existing feature, check its method and contract
first; revisit catalogs if the solution is unsuitable. Briefly explain the choice.
Preserve a suitable existing integration.

Account for container width and height limits. If the UI does not fit, check
[game display settings](https://dev.vk.ru/ru/games/settings/general/display)
or [mini app display settings](https://dev.vk.ru/ru/mini-apps/settings/general/display)
and the [Appearance section of VK Bridge](https://dev.vk.ru/ru/bridge/overview#Внешний%20вид).
Choose a responsive layout, container resizing, or scrolling.

For every added, changed, or reviewed Bridge method, find its name in the
[public catalog](https://dev.vk.ru/en/bridge/overview) and **read its article** at
`https://dev.vk.ru/en/bridge/{method_name}`. Establish platform/client support,
limits, parameters, results, and events. Check the SDK version; use
`bridge.supportsAsync` to check support for invoked methods.
`bridge.supports` is deprecated.

For VK API, find the method in the [public list](https://dev.vk.ru/en/method) and
read its key type, permissions, parameters, response, and limits. Bridge transport
support does not establish access to a nested API method. If a source is
unavailable, identify the unverified part and do not invent parameters. Continue
other confirmed integration work. Find incoming event descriptions in the called
method's article or lifecycle documentation.

## Check the result

Run the affected flow. For creation/migration, check Init: first call, success,
result:false, error, and no response. When changing Bridge behavior, check the
application feature: parameters, result, error/cancellation, and unsupported
methods. Save and run the relevant tests. Reuse suitable project tests and mocks;
otherwise use [bridge-simulator](references/testing.md). Tests must call application
code and read application state. Perform a full inspection for creation/migration
or when requested.

Report chosen technologies, changes, commands and results, and unverified clients
and settings. Distinguish `pass`, `fail`, `not_applicable`, `not_verified`, and
recommendations. A local test does not establish live client operation or moderation approval.
