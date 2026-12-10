# Application hosting

## Required conditions

**Hosting, backend, application resources, CDNs, and third-party APIs must be
accessible to users in Russia. Check before deploying.** Opening a page from your
machine does not establish that its entire request chain is accessible from Russia.
If that check is unavailable, report not_verified and do not declare hosting ready.
If unavailability is confirmed, select an accessible service or change loading;
an optional external service must not block application startup.

- The app and resources must open over HTTPS.
- For Web/Mobile Web, the server must allow embedding in target VK/OK clients. Check redirects, X-Frame-Options, and CSP frame-ancestors for the domains in use, including vk.ru/ok.ru. CORS permissions do not replace iframe permissions.
- All declared clients must have application file URLs configured. A URL such as vk.ru/app123 launches the app in the platform; it is not a hosting URL.
- Keep the backend and secrets out of the published client build. [VK hosting](https://dev.vk.ru/en/mini-apps/development/hosting/overview) serves static files and does not run server code.

## Prepare deployment

For VK static hosting, read [vk-miniapps-deploy](https://github.com/VKCOM/vk-miniapps-deploy)
and [vk-hosting-config.json](https://dev.vk.ru/en/mini-apps/development/hosting/config-file).
Build the project and check:

1. static_path points to build output, and endpoints to existing entry files.
2. app_id and environment match the task; the developer has authorized the selected prod/dev URL and test group changes.
3. CSS, chunks, images, and fonts load in the built app at the final URL. Configure paths using the project's bundler.
4. After deployment, URLs match application settings; check launch inside the target platform.

For production deployment, save the uploaded version number. If the CLI requests
an administrator confirmation code, wait for it and enter it in the current session.
Do not rerun deploy to continue confirmation: another upload creates another version.
If the session is interrupted, first determine the saved version's status and
confirmation procedure from the installed deploy package's instructions.
Do not declare a new production version published before confirmation completes.

Deploy versions below 1.0.0 are unsupported. Do not use VK Tunnel as a supported
test hosting method; prepare a working HTTPS URL.

Changing origin makes cookies/localStorage from the old hosting unavailable.
Check preservation of required data through VK Storage/backend. Changing only
the URL path does not change origin or clear localStorage by itself.

To test native iOS before approval, use administrator-accessible development mode
or a test group. User access requires Company Name and the relevant approval.
If deployment, dashboard, or client access is unavailable, list the specific remaining checks.
