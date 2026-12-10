# Game SDK

Preserve the engine, game controls, and working features. When creating or migrating,
integrate Bridge and check Init; choose additional APIs for the task.
VKUI can suit menus or other screens; if selected, read the [VKUI instructions](vkui.md).
Being a game requires neither adopting nor avoiding VKUI.

## Choose relevant instructions

Read instructions from every applicable row before implementing. Migrating a game
with deployment requires package setup, Bridge, hosting, and an initialization test.

| Task | Read |
| --- | --- |
| Create/migrate a game, integrate or update SDKs | [Package setup](project-setup.md), [Bridge](bridge.md) |
| Invitations, stories, files, and other platform actions | [Bridge](bridge.md), then each selected method's article |
| Social network data or game achievements | [VK API and OK API](vk-api.md) |
| Game screens, back navigation, or direct links | [Navigation](navigation.md) |
| Build and deploy | [Hosting](hosting.md) |

## Check the integration outcome

- For social features, choose a suitable [game mechanic](https://dev.vk.ru/en/games/promotion/game-mechanics/overview). Check the recipient, transferred data, and cancellation. Offer it during a suitable pause without interrupting gameplay.
- For [leaderboards](https://dev.vk.ru/en/games/promotion/game-mechanics/leaderboards), check settings and server-side achievement submission. Opening a Bridge dialog alone does not save the score.
- Progress must be saved and synchronized across devices through VK Storage or a backend. During creation/migration, locate progress and record storage. If it remains only in localStorage, propose platform storage; read [VKWebAppStorageSet](https://dev.vk.ru/en/bridge/VKWebAppStorageSet) and [VKWebAppStorageGet](https://dev.vk.ru/en/bridge/VKWebAppStorageGet). Check saving and restoration in a new game instance with empty localStorage. Preserve an already working backend.
- On [minimize](https://dev.vk.ru/en/games/how-to/handle-minimize-and-restore-events), audio must stop. On return, restore the user's prior settings, including muted sound.
- Client system buttons must not cover game controls. Show errors and confirmations in the game interface, without browser alerts.
- Do not add third-party authentication or phone/email collection. Use the project's launch-parameter authentication.

Apply these requirements to the changed feature. Check monetization through granting
and persisting a reward or purchase; general SDK checks are insufficient.

For creation/migration, check initialization. After changing Bridge behavior,
save and run a [game feature test](testing.md) with project mocks or bridge-simulator.
