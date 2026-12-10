# SDK setup and updates

## Choose packages

Find package.json, the lockfile, entry point, and existing Bridge integration.
For a new React mini app or plugin, use
[create-vk-mini-app](https://dev.vk.ru/en/mini-apps/getting-started/create-vk-mini-app)
with the appropriate template. For a game, preserve a suitable engine and bundler.
Do not use a new-project generator to update one package in an existing project.

Check versions, peerDependencies, Node/bundler requirements, and migration guidance
for affected packages. Use the project's package manager and lockfile.
VKUI 6+ does not integrate Bridge automatically; the vkui-only template also lacks
it. If the task involves VKUI, read [its sources](vkui.md).

## Required launch conditions

- Read [Bridge setup](https://dev.vk.ru/en/bridge/getting-started) and [VKWebAppInit](https://dev.vk.ru/en/bridge/VKWebAppInit).
- Send Init as the first event, before API requests and lengthy loading, within 30 seconds of launch. Check imported modules and third-party SDKs too.
- Handle negative responses, errors, and no response. An application timeout does not mean successful initialization.
- Hosting, assets, CDNs, and third-party APIs must be accessible from Russia. External requests must not delay Init. See [hosting](hosting.md) for detailed checks.

Installing an npm package at build time is acceptable. Check where users receive
the built files from: switching to an external CDN does not by itself improve availability.

## Build and run

Use a working HTTPS URL; VK Tunnel is not a supported route.
For device issues, see [Eruda/Android debug](https://dev.vk.ru/en/mini-apps/development/debugging).
Use [project mocks or bridge-simulator](testing.md) for responses and errors.
When creating or migrating, save and run a test of the application's initialization
function: Init first, success, result: false, error, and no response.
Run the build and the changed feature.
