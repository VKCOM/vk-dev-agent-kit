# Migrate an existing game to VK

Read [VK authentication](launch-auth.md). Find the existing platform module:
sign-in, player ID, progress loading, and backend calls. Preserve its interface
and connect VK to game functions through it. Do not rewrite the engine for sign-in.

## Preserve accounts and data

- Add VK as a verified identity source in the existing backend. Link it to the internal player ID. IDs on different platforms do not mean the same identity even when their numbers match; account for platform and app.
- Use launch parameters for sign-in to the VK version. The old platform's sign-in must not block the game in VK; preserve it in the original version.
- To transfer an old account, use an existing verified link. An ID from a link, request body, or localStorage does not prove ownership of the old account.
- Load an already linked VK profile. If none exists and the old account link is unverified, create a separate profile and preserve old data. Subsequent sign-in must find the same player. Do not merge accounts by matching ID or name; state the history migration limitation.
- If a backend already stores progress and purchases, preserve it and its data format. Do not move everything to new storage just because the platform changes.
- Without a custom backend, use VK Storage for ordinary progress. Do not turn a local save into a verified purchase or leaderboard score.

## Connect the VK version

Find calls to the old SDK in game code. Connect new sign-in to loading and saving
the current player; failed sign-in must not select another user's or a test account.
Preserve error handling and the ability to retry.

When available, use `vk-mini-apps-sdk-integration` for Init, SDKs, and progress persistence.
Otherwise read articles for selected Bridge methods and check support through
`supportsAsync`. For payments and saved purchases, use `vk-mini-apps-monetization` when
available: an old platform's payment result does not confirm a VK purchase.

In [checks](testing.md), trace the path from sign-in to progress loading and writing.
Compare equal IDs across platforms, attempts to claim an old account, and repeated
sign-in. Check code to ensure the original game version retains its own route.
