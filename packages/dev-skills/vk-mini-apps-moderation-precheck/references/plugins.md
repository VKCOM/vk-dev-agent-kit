# Community plugins

Read section 4.3 of the [rules](https://dev.vk.ru/en/mini-apps-rules),
[creation and setup](https://dev.vk.ru/en/plugins/creating-and-settings), and general
sections 1–3. Open [plugin moderation](https://dev.vk.ru/en/plugins/catalog).
Clarify the publication goal. For the catalog, also check 4.1, declared platform
support, and plugin catalog conditions. VK Mini Apps plugins are not OK group
applications; those use a different publication route.

## Follow installation and use

| Context | Actions and observations |
| --- | --- |
| Direct link without a community | Open the benefit description, instructions, and installation button. Check [VKWebAppAddToCommunity](https://dev.vk.ru/en/bridge/VKWebAppAddToCommunity), cancellation, returned community, and transition to setup. |
| Immediately after installation | As a new administrator, complete instructions and setup without author assistance. As a subscriber, check the state shown before setup is complete. |
| After setup | As administrator, check management and available result previews. As subscriber, perform the target function. Setup results must affect actual user behavior. |
| Another community | Install in an isolated test community. Check independent settings, data, widget, and messages. Working only with a hard-coded group ID does not establish support for new customers. |
| Role or community change | Check restoration, context changes, and requests for another group ID. Old data and permissions must not apply to the new context. |

Use verified launch parameters or a test server session. Changing a role label in
UI does not establish server protection. Following [code review](code-review.md),
trace user, community, and role checks on sensitive operations; verify rejection
through a direct request to the test API. Use `vk-mini-apps-launch-security` for authentication
and authorization and `vk-mini-apps-sdk-integration` for installation and community calls
when available. Check plugin launch-parameter sign-in and VK ID identification
on an associated website separately, including linkage to the service account.

## Check conditional features

- For messages and notifications, read 4.3.3–4.3.4 and 2.7: check purpose, consent, community, recipient, and link to the right screen. For widgets, check an actual update; a preview dialog does not prove publication.
- For personal data or user content, follow shared code instructions. For stores or monetization, read the [service profile](mini-apps.md). An ad or virtual-payment mock is insufficient for monetary payments.
- Check desktop, mobile web, and native clients under 4.3.6. Mark unavailable clients `not_verified`. Separately run [UI checks](ui-review.md) in settings and user modes.

Under 4.3.5 and 4.3.7, check the main function, third-party content, and external
navigation. For duplication concerns, provide a concrete counterpart and matching
function. If installation, backend, or roles are unavailable, preserve available
check results and list the context needed for the rest.
