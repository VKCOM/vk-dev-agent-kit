---
name: vk-mini-apps-publication-assets
description: >-
  Helps select, prepare, and update dashboard materials for a VK game, mini app,
  or plugin: copy, icons, banners, snippets, screenshots, video, and launch screen
  Lottie. Use for single assets, general requests to prepare a new project's
  visuals, and substantial UI or visual-style changes to review and refresh
  publication materials.
---

# VK Mini Apps Publication Assets

Help the user understand which materials serve their goal and which presentation
options the dashboard provides. Prepare the requested copy and files; explicitly
offer missing materials and explain their purpose.

For reading pages and searching dev.vk.ru documentation, strongly prefer the connected VK Dev MCP.

## 1. Define the goal and materials

Inspect the product and existing materials. Use the project and context to establish
the goal, [product type](https://dev.vk.ru/en/general/app-types), language, and scope:
in-product visuals, dashboard materials, or both. Briefly state the scope and preserve
a suitable name and style. If the product cannot run, use owner-confirmed facts.

From the profile's documentation, explain relevant fields, display locations,
required and optional materials, and automatic generation. Explicitly offer missing
applicable banners, snippets, and publication screenshots.

After substantial UI, style, or feature changes, identify outdated materials and
explicitly offer to update them. Complete requested work, including an agreed full
set, directly. Offer extras separately without delaying the task, respect refusals,
and update only affected materials.

## 2. Read requirements and the relevant workflow

Choose a profile:

- Games: [Information](https://dev.vk.ru/en/games/settings/general/information)
  and [Design](https://dev.vk.ru/en/games/settings/general/design).
- Mini apps: [Information](https://dev.vk.ru/en/mini-apps/settings/general/information)
  and [Design](https://dev.vk.ru/en/mini-apps/settings/general/design).
- Plugins: [creation and settings](https://dev.vk.ru/en/plugins/creating-and-settings);
  apply mini app settings with the plugin's purpose in mind.

Open articles for the relevant fields. Do not transfer dimensions, required status,
or limits between profiles. Record the field, requirements, and source URL. If the
target dashboard form differs from the article, record the discrepancy and use
that form's limits.

Resolve paths relative to this `SKILL.md`; nested links are relative to their reference.

| Materials                                                   | Read                                     |
| ----------------------------------------------------------- | ---------------------------------------- |
| Title, description, banner caption, or other dashboard copy | [Copy](references/copy.md)               |
| Icon, banner, snippet, or cover                             | [Static graphics](references/images.md)  |
| Publication screenshots                                     | [Screenshots](references/screenshots.md) |
| Publication video                                           | [Video](references/video.md)             |
| Launch screen icon in Lottie                                | [Lottie](references/lottie.md)           |

For a complete set, first list fields needed for the publication goal, then read
the corresponding workflows. For a single asset, the relevant workflow is enough.

If the field cannot be determined from context, clarify its purpose or display
location in terms the user understands.

If MCP cannot retrieve an article, find it through the [guide](https://dev.vk.ru/en/guide)
or `site:dev.vk.ru` search; try HTTP or a JavaScript-capable browser.
Verify that you obtained the article text. If the source is unavailable, continue
using confirmed facts and mark unknown limits `not_verified`.
Dashboard access is not required to create files from documentation you have read.

## 3. Prepare and check

Create materials for the selected workflow. Check copy and depicted features
against the product. Save editable graphic sources and final exports.
For screenshots and video, use the working interface with test data.
Exclude personal data, tokens, and launch parameters from publication.

Read sections 3.1 and 3.6 of the [placement rules](https://dev.vk.ru/en/mini-apps-rules).
The title and description must explain the product's contents. Do not imitate
official pages, notifications, VK approval status, or another app's name or design.
Do not use the VK brand in the title and description, or prohibited decorative
attention devices in graphics, except where the rules explicitly allow an exception.
Materials must match the application's style and functions.

Run [technical checks](references/tools.md) using the target field's limits and
open the final images, video, or animation. Dimension checks do not establish
readability, content, consistent style, or dashboard acceptance.
Mark missing checks `not_verified` and concrete violations `fail`.

When available, use `vk-mini-apps-sdk-integration` for product launch and display,
`vk-mini-apps-launch-security` for access and data issues, and `vk-mini-apps-monetization` to check
claims about payments, ads, and paid features. Use `vk-mini-apps-moderation-precheck` for
a general review before publication. Each package works independently;
a single asset does not require a full audit. If materials meet the limits you
read but the dashboard rejects them, record the discrepancy and suggest reporting
it. When available, use `vk-mini-apps-platform-feedback` to draft the report and choose support.

## 4. Deliver the result

Provide ready-to-use copy and files with a short summary:

| Dashboard field and display location | File or ready-to-paste copy | Dimensions and format | Status                                                       |
| ------------------------------------ | --------------------------- | --------------------- | ------------------------------------------------------------ |
| …                                    | …                           | …                     | Created / missing / needs update / generated by the platform |

For a complete set, list every required field and identify optional opportunities
separately. For a single asset, one row is enough.

Include editable sources, check results, and remaining actions. For missing or
outdated materials, state what you propose to prepare. Ask the owner for unknown
contacts, Company Name, and legal details.

Report dashboard upload and moderation status separately.
