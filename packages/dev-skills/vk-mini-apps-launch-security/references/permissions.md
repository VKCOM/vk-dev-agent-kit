# Permissions and access tokens

Before editing, read the permissions section of the
[Bridge overview](https://dev.vk.ru/en/bridge/overview) and the selected method's
article. Load only the needed articles:

- [VKWebAppGetAuthToken](https://dev.vk.ru/en/bridge/VKWebAppGetAuthToken) — user token;
- [VKWebAppGetCommunityToken](https://dev.vk.ru/en/bridge/VKWebAppGetCommunityToken) — community token;
- [VKWebAppCheckAllowedScopes](https://dev.vk.ru/en/bridge/VKWebAppCheckAllowedScopes) — VK API scopes;
- [VKWebAppGetGrantedPermissions](https://dev.vk.ru/en/bridge/VKWebAppGetGrantedPermissions) — device permissions.

## Tie access to a feature

- Use verified launch parameters for sign-in. Do not request an API token just to identify the user.
- Request only access required by the selected feature. Read the API method article: Bridge support does not establish an appropriate token type or permissions.
- Check granted access from the response, not the requested list. A response object or nonempty array does not mean the required permission was granted.
- Check device permissions, VK API scopes, and community roles separately. One does not confirm another.
- Handle refusal, partial access, token expiry, and errors. Explain feature unavailability, preserve data and other available actions. Do not loop permission requests indefinitely.

Follow the selected method and platform contract when obtaining a token.
A user token in a Bridge response is not itself an error; do not store it in URLs,
logs, or public storage. Keep the app secret and server tokens out of client code.

When available, use `vk-mini-apps-sdk-integration` for calls and `supportsAsync` checks.
Otherwise read the method article, check the SDK, and verify support yourself.
Preserve safe feature behavior for unsupported methods.

After editing, perform [feature checks](testing.md).
