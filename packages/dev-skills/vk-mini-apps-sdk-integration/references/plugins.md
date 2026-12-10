# Community plugin SDK

Read [plugin creation and setup](https://dev.vk.ru/en/plugins/creating-and-settings).
A plugin extends a particular community's capabilities. Such VK Mini Apps plugins
are not published to OK; OK group applications are created separately.
Choose a suitable interface stack; create-vk-mini-app and VKUI can provide a new React base.

## Choose relevant instructions

Read instructions from every row relevant to the request before implementing.

| Task | Read |
| --- | --- |
| Integrate or update SDKs | [Package setup](project-setup.md) |
| VKUI components and design | [VKUI](vkui.md) |
| Screens and back navigation | [Navigation](navigation.md) |
| Installation and platform actions | [Bridge](bridge.md) and the selected method's article |
| Community data/messages or widgets | [VK API](vk-api.md) |
| Build and deploy | [Hosting](hosting.md) |

## Check the required modes

- Without a community, show the plugin description and installation button. Use [VKWebAppAddToCommunity](https://dev.vk.ru/en/bridge/VKWebAppAddToCommunity); check community launch settings, cancellation, and returned group_id.
- After installation, administrators need instructions and settings; users need the configured feature. Before setup is complete, show users a clear placeholder.
- Use the community and role already verified by project code. Hiding a button does not replace server authorization. For authentication, signatures, and server authorization, use `vk-mini-apps-launch-security` when available.
- For a [widget](https://dev.vk.ru/en/api/community-apps-widgets/getting-started), check its update in the community. A Bridge preview does not establish an update.
- For messages, check permission, sending from the correct community, and a link to the correct plugin screen.

After changing Bridge behavior, save and run a [plugin feature test](testing.md)
with project mocks or bridge-simulator.
List unavailable role, backend, or settings checks separately.
