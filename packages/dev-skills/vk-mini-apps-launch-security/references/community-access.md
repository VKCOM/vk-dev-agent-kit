# Community access

Read [launch parameters](https://dev.vk.ru/en/development/launch/launch-params),
especially `vk_group_id` and `vk_viewer_group_role`, and
[plugin creation and setup](https://dev.vk.ru/en/plugins/creating-and-settings).
For server sign-in, perform [authentication verification](launch-auth.md).

- Inside a plugin, use launch parameters. On an associated website, use VK ID for identification; that is a separate flow.
- Without a community, open a landing page. Missing `vk_group_id` does not grant access to a default community.
- Separate administrator and user features. Subscriber preview mode changes display, not permissions.
- Check access on the server before reading private data or changing settings. Bind user, role, and target community; substituting `group_id` in a request must not grant access to another community.
- Choose allowed roles for every action. Do not treat `editor`, `moder`, `member`, and `none` as administrators merely because the role string is nonempty. Unknown roles grant no privileges.
- `vk_viewer_group_role` records the role at launch; a valid signature or session does not guarantee current rights. Before every administrative action, verify current permissions on the server through the project's authorization mechanism. Deny access if the role was revoked or current rights cannot be verified. Read the relevant API method article when an API check is needed.

A community token does not replace checking user authorization. Read
[permissions](permissions.md) to obtain one. Use `vk-mini-apps-sdk-integration` for
installation, landing pages, and screen transitions when available.

In [tests](testing.md), check administrators and users, launch without a community,
community substitution, direct attempts to call an administrative method, and
role revocation during an active session.
