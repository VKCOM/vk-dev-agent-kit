# VK API and Odnoklassniki API

## Verify the method and access

Identify the target platform before choosing a method:

- For VK, find the method in the [VK API method list](https://dev.vk.ru/en/method) and read `https://dev.vk.ru/en/method/{method_name}`.
- For OK, use the official [OK REST API reference](https://apiok.ru/en/dev/methods/rest/). This file does not reproduce the OK method catalog; the VK method list does not document OK methods.

Read the selected platform's method article. Check key type, permissions, API
version, parameters, response, and limits. A public method does not work with
every key. Do not promise automatic posting on a user's behalf from an embedded
app merely because the method exists.

Keep service and privileged keys on the server. Do not call service-key methods
through client-side Bridge. Reuse project authentication and request only necessary
permissions; do not add a new sign-in system just for API access.

## Choose the invocation path

- For [CallAPIMethod](https://dev.vk.ru/en/bridge/VKWebAppCallAPIMethod), check Bridge support and nested API method permissions separately. supportsAsync does not establish those permissions.
- For direct HTTP to VK, read the [request format](https://dev.vk.ru/en/api/api-requests). Do not copy Bridge parameters without checking. Obtain api_host from the available [platform configuration](https://dev.vk.ru/en/mini-apps/development/api-calls).
- For OK, read [OK API integration](https://dev.vk.ru/en/ok/development/api) to choose between client-side Bridge and server-side signed REST requests. With Bridge, request a token using append_local: true, read local_access_token, and call the OK method using use_local: true with that token in params.access_token. Check the relevant event articles for support and permissions. VK and OK methods are not interchangeable; obtaining VK configuration must not block an OK request.

## Check responses and errors

Call the application's function and check that the required data is displayed or
changed. Handle missing permissions, request errors, and rate limits.
Do not send requests on every render or game frame.

Retries need a delay and attempt/time limits. Retry a state-changing operation
only when duplicate side effects are ruled out. If the outcome is unknown,
first determine whether the operation completed.

In tests, replace API responses with specified data. For CallAPIMethod, use
[project mocks or bridge-simulator](testing.md). Check live API permissions separately.
