---
name: vk-mini-apps-roadmap
description: >-
  Plans and guides a VK/OK game, mini app, or plugin from an idea or an existing
  project to launch. Use for broad project creation, migration, development, and
  substantial UI rework tasks that require identifying stages and dependencies
  and coordinating multiple specialized skills.
---

# VK Mini Apps Roadmap

Guide the project toward the user's goal. Choose the order of work based on
dependencies and the project's current state. For a single feature, use the
relevant specialized skill without following the entire roadmap.

## 1. Establish the project's destination

Use the conversation and available project to turn a general request into a
working brief. State the goal, intended result, and assumptions. Do not require
the user to rewrite the prompt, name skills, or know dashboard fields. Ask only
for missing information or decisions that materially affect the work.

Inspect the available project and establish:

- The problem the product solves, its audience, and its usage context.
- Its [type](https://dev.vk.ru/en/general/app-types): game, mini app, or plugin.
- Target platforms, clients, and distribution route.
- What already works and the user's constraints.

Determine the type from the purpose and user flows. Community-specific work is
a reason to consider a plugin. For an external API integration, check the
standalone route in the app types article: embedded-app placement requirements
do not apply to it.

Distinguish a prototype, distribution by direct link, and catalog publication.
Check the suitability of the chosen route before costly changes using the
articles for [games](https://dev.vk.ru/en/games/catalog/overview),
[mini apps](https://dev.vk.ru/en/mini-apps/catalog/getting-started),
or [plugins](https://dev.vk.ru/en/plugins/catalog).

Check flows and UI against `vk-mini-apps-moderation-precheck` during planning.

## 2. Resolve dependencies early

Before implementing a dependent feature, establish:

- Product type and distribution route → applicable requirements, including whether
  monetization is required. Use the relevant sections of the
  [placement rules](https://dev.vk.ru/en/mini-apps-rules).
- What the user receives for payment → permitted payment method, persistence,
  and whether server-side code is needed. For mini apps, start with
  [selling goods](https://dev.vk.ru/en/mini-apps/monetization/payments);
  for games, use [in-game purchases](https://dev.vk.ru/en/games/monetization/digital-goods).
- Data and actions that need protection → sign-in and access control.
  For plugins, account for the community and roles; start with
  [creation and setup flows](https://dev.vk.ru/en/plugins/creating-and-settings).
- Target clients → availability of the required platform features and how to
  verify them. Establish VK/OK and client support from the chosen methods' articles.

Preserve a suitable stack, working integrations, and the user's constraints.
For example, a project without a backend is a reason to consider
[VK Storage](https://dev.vk.ru/en/bridge/VKWebAppStorageSet) for ordinary progress.
If a chosen feature requires a server, explain the dependency and offer options.
The user decides whether to change the product.

Distinguish mandatory requirements, recommendations, and technical limitations.

## 3. Use specialized skills and MCP

Once per session, compare the running VK Dev MCP version from its instructions
or connection metadata with `npm view @vkontakte/dev-mcp@latest version`.
If a newer version is available, tell the user and suggest updating and restarting
MCP. Check separately installed skills with `npx skills@latest check`.
If a check is unavailable, say so and continue the task.

| Skill                              | When to use it                                                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `vk-mini-apps-sdk-integration`     | Launch, SDKs, platform features, UI, navigation, and hosting                                                         |
| `vk-mini-apps-launch-security`     | Sign-in, server authorization, data access, and key protection                                                       |
| `vk-mini-apps-monetization`        | Monetization model, ads, purchases, and fulfillment                                                                  |
| `vk-mini-apps-publication-assets`  | Choosing and preparing dashboard materials; reviewing and updating them after substantial interface or style changes |
| `vk-mini-apps-moderation-precheck` | Final review, rejection analysis, and rechecking fixes                                                               |
| `vk-mini-apps-platform-feedback`   | Platform, library, or documentation issues and feature requests                                                      |

Find and read the relevant skill in the client's catalog or through Skills over
MCP yourself. Take technical procedures from it. If a skill is unavailable,
continue using accessible public documentation and identify unverified parts.

Prefer VK Dev MCP for documentation: open a known article with `vk_docs_get_page`;
otherwise use `vk_docs_search`, then read the resulting article in full.
Load sources for the current decision and selected product. If MCP is unavailable,
read the public page through another available method.

MCP provides documentation and skills. Verify actual dashboard settings, build
behavior, and publication state through the available project, client, and dashboard.

## 4. Build and follow the roadmap

Propose a short plan: step → observable result → dependencies.
For each recommended next step, name the action and the result it will produce.
Execute work already within the user's request; offer additional work separately.
Ask only for information and decisions that affect subsequent work.
Start at the relevant stage.

1. For a new or migrated project, first get it running inside the selected platform
   using `vk-mini-apps-sdk-integration`. Find launch problems before extensive changes.
2. Complete the main user flow from action to outcome and reopening the app.
   Apply `vk-mini-apps-launch-security` and `vk-mini-apps-monetization`
   to the relevant parts of that flow.
3. Prepare [hosting](https://dev.vk.ru/en/mini-apps/development/hosting/overview)
   through `vk-mini-apps-sdk-integration`. Use `vk-mini-apps-publication-assets`
   to identify materials for the user's goal and explain their dashboard fields.
   Explicitly offer to create missing applicable banners, snippets, and publication
   screenshots; include them directly when already in scope. Create materials from
   a working version with confirmed features.
4. Before release, use `vk-mini-apps-moderation-precheck`. Route findings to the
   relevant skill, accounting for dependencies. Review the version being released.
5. If the goal includes publication, bring this version to the requested state:
   deployment, submission, or catalog placement. For submission, use the instructions
   for [games](https://dev.vk.ru/en/games/catalog/moderation),
   [mini apps](https://dev.vk.ru/en/mini-apps/catalog/moderation),
   or [plugins](https://dev.vk.ru/en/plugins/catalog).
   If dashboard access is unavailable, provide the specific remaining actions.

For a suspected platform issue, use `vk-mini-apps-platform-feedback` at the current
stage. Prepare a report; send it only when the user explicitly asks.

## 5. Account for project changes

Reuse completed work and checks only where they remain valid. After a product
change, revisit dependent decisions and update the plan. Use the skills mapped in
section 3 for every affected area; a change may require several skills.

After substantial changes to the interface, style, or main screens, use
`vk-mini-apps-publication-assets` to review materials for missing or outdated assets.
Create or update the affected materials when this is already in scope; otherwise
explicitly offer to do so. A local UI fix does not by itself require regenerating
the full set.

Continue independent steps when one stage is blocked. Identify the specific
missing action or user decision.

Briefly record what is done, its evidence, what remains, and the next step.
Distinguish completed implementation, a verified version, moderation submission,
and approval.
