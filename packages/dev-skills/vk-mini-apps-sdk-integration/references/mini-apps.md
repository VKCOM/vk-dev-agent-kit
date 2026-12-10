# Mini app SDK

For a new React mini app without a specified stack, recommend create-vk-mini-app
with VKUI, Bridge, and vk-mini-apps-router. In an existing project, choose a solution
for the current task while preserving the working stack. If the service operates
for a particular community, check the [plugin route](plugins.md).

## Choose relevant instructions

Read instructions from every row relevant to the request before implementing.

| Task | Read |
| --- | --- |
| New project, migration, or SDK update | [Package setup](project-setup.md) |
| VKUI components, theme, spacing, or responsiveness | [VKUI and AI resources](vkui.md) |
| Screens, back navigation, modals, or direct links | [Navigation](navigation.md) |
| Social features, permissions, storage, or media | [Bridge](bridge.md), then the selected method's article |
| Read/change social network data | [VK API and OK API](vk-api.md) |
| Build and deploy | [Hosting](hosting.md) |

## Check the integration outcome

- For a [social feature](https://dev.vk.ru/en/mini-apps/promotion/social-mechanics/overview), check what the user receives. Sharing a link with a friend and sending a community message are different tasks; the latter needs permission and server-side sending. Declining a social mechanic must not restrict the service's other features.
- For files, check that the user receives the intended image or document. Opening a dialog does not establish downloading or publication.
- For storage, check writing and reading data again. For cross-device synchronization, use VK Storage or a backend.
- Internal navigation must work as an SPA. On SDK refusal, preserve entered data and the ability to continue.
- System buttons must not cover service actions. Supported dark mode must work on all affected screens, including custom styles.
- Use interface dialogs instead of browser alert/confirm. Do not add unnecessary login/password entry or replace launch parameters with VK ID sign-in.

After changing Bridge behavior, save and run an [application feature test](testing.md)
with project mocks or bridge-simulator.
