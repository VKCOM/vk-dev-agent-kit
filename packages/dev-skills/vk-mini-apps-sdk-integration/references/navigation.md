# Navigation

**Internal navigation must work as an SPA.** Loading another HTML document between
sections can open an internal browser and lose state. Find existing screens/scenes,
history, and back handlers.

- For a game engine, use its transitions and add URL/history handling when the task needs it.
- For a React/VKUI interface, recommend [vk-mini-apps-router](https://github.com/VKCOM/vk-mini-apps-router).
- Preserve another existing router if it provides the required behavior.

When selecting the VKUI router, read [setup](https://dev.vk.ru/en/libraries/router/setup)
and [router types](https://dev.vk.ru/en/libraries/router/router-types).
Its Hash/HashParam variants are for platform apps; Browser is for use outside VK.
Align the direct link format with the chosen router.

## What to check

1. Interface controls and system back lead to the expected screen; exit is available from the first screen.
2. Back closes a modal as required by the task. For the VKUI router, read [modal windows](https://dev.vk.ru/en/libraries/router/modal-windows). Do not add a second handler over a working one.
3. Direct links open the correct data; unknown routes, unknown IDs, and malformed encoded parameters produce a clear result with a return to a working screen. Check cold launch and fragment changes in an already open app. For the VKUI router, read [error handling](https://dev.vk.ru/en/libraries/router/handling-errors); handle parameter parsing and data loading errors in application code.
4. When changing fragment handling, account for the [app cache](https://dev.vk.ru/en/mini-apps/development/cache) and [VKWebAppChangeFragment](https://dev.vk.ru/en/bridge/VKWebAppChangeFragment). Reading location.hash only at startup is insufficient to restore an already open app. First check the router's existing handling.
5. External links lead to resources on the current social network: VK → VK, OK → OK. An internal feature must not send the user to another platform.

For added client-control methods, read their articles following the
[Bridge instructions](bridge.md) and check target client support.

## Check history after closing a modal

Follow list → form → settings. Close settings with system Back, then repeat
with the close button and an available gesture. After each method, check the
screen, URL, saved fields, and next Back: it must reach the expected previous
screen without an extra step on the same form.

When using a router, first check its modal opening and closing operations.
With custom history, account for whether the app added a modal entry: replacing
it with the form URL can leave two adjacent entries for the same form.
Also check closing after a direct-link launch with no prior app history entry.

## If the project parses URLs itself

Treat decoding errors as an unknown route. For example, for a numeric item ID
(adapt the ID format to the project):

```js
function parseItemRoute(hash) {
  const match = /^#\/items\/([^/]+)$/.exec(hash);
  if (!match) return { type: 'not-found' };
  try {
    const id = decodeURIComponent(match[1]);
    return /^\d+$/.test(id)
      ? { type: 'item', id }
      : { type: 'not-found' };
  } catch {
    return { type: 'not-found' };
  }
}
```

For `not-found`, show a message and a route to the catalog. Check item existence
separately: a valid URL ID does not mean the data exists.
