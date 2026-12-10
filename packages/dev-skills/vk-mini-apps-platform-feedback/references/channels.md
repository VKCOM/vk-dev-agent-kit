# Reporting channels and forms

## Library or tool

Choose the repository by the failure location. Before drafting, read its
`.github/ISSUE_TEMPLATE/`, `CONTRIBUTING`, and `contact_links` if present.
Start with the form selector linked below. If GitHub does not return the text,
read the file through raw.githubusercontent.com or the public GitHub API.

| Affected area | Destination | What to include |
| --- | --- | --- |
| VK Bridge, types, and `vk-bridge-react` hooks | [vk-bridge](https://github.com/VKCOM/vk-bridge/issues/new/choose) | The React package is in the same repository. Include Bridge and React package versions when involved, the method, parameters, and received events. |
| VKUI components and styles | [VKUI](https://github.com/VKCOM/VKUI/issues/new/choose) | Choose Bug Report, Feature request, or Documentation. For a bug, prepare a minimal screen with VKUI and React versions. Questions and proposed improvements can also go to [Discussions](https://github.com/VKCOM/VKUI/discussions). |
| Navigation, history, and modals in `vk-mini-apps-router` | [vk-mini-apps-router](https://github.com/VKCOM/vk-mini-apps-router/issues/new/choose) | Provide route configuration and the navigation sequence, including how the user goes back. |
| `vk-miniapps-deploy` CLI | [vk-miniapps-deploy](https://github.com/VKCOM/vk-miniapps-deploy/issues/new/choose) | The form's platform means Windows/Linux/MacOS. Add Node.js, the command, and sanitized configuration; a hosting service failure may require support. |
| Project generation with `create-vk-mini-app` | [create-vk-mini-app](https://github.com/VKCOM/create-vk-mini-app/issues/new/choose) | Include generator version, template, command, Node.js, package manager, and OS. For a CLI failure, do not invent a client for the Platform field: explain it in the description. |

Bridge, router, deploy, and the generator currently have Bug Report forms; check
whether a Feature request form exists when reporting. If absent, use the
repository's suggested discussion channel or a blank issue when available.
Otherwise choose support. Do not describe a feature request as a confirmed bug.
The [Bridge form](https://github.com/VKCOM/vk-bridge/tree/master/.github/ISSUE_TEMPLATE)
defines report fields, but a call through Bridge alone does not prove a package bug.

[vk-apps-launch-params](https://github.com/VKCOM/vk-apps-launch-params) was archived
when this skill was prepared. Check its current status; do not direct a new issue
to an archived repository. Questions about the current launch contract belong
with documentation and support.

For another package, find `repository` and `bugs` in its package.json and verify
the official repository. Do not construct a GitHub URL from the npm package name.

## Platform or general support

For VK/OK client, API, dashboard, advertising, payment, or hosting service failures,
or when the cause is unclear, open [developer support](https://dev.vk.ru/en/support).
Choose the relevant topic: API, games, mini apps, documentation, or another question.
Support also suits users who do not want to create a GitHub issue. If the page
offers a separate bug tracker, follow its conditions for reliably reproducible
bugs; when unsure, use support.

Add the app ID, affected page, and sanitized request/response when relevant.
Reuse the remaining facts from the draft. For `VKWebAppCallAPIMethod`, distinguish
Bridge transport from the nested API method's response. Do not send every API
failure to Bridge.

If support is unavailable, try HTTP or a browser and verify that you read the
page text. If that fails, preserve the draft and link and report the channel's
unavailability. Do not invent a form URL or available topics.
