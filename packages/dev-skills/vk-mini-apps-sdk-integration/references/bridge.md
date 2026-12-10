# Features through VK Bridge

## Read the article before changing code

Find the function the button or other user action should call. Choose a method
from the [public catalog](https://dev.vk.ru/en/bridge/overview) and read
`https://dev.vk.ru/en/bridge/{method_name}`.
For OK, also read [platform specifics](https://dev.vk.ru/en/ok/development/bridge).

Establish whether the method suits the product type, platforms, and clients;
required parameters; what responses and events confirm; and how cancellation and
errors are returned. A name in SDK types does not replace the public article.
Compare parameters and all response forms with the article and project SDK types,
including client differences and data availability or quality indicators.
If examples, descriptions, and types disagree, check official code, handle
confirmed variants, and identify remaining uncertainty. Pass only parameters
confirmed for the target client. Take cancellation codes and indicators from the
source; if cancellation cannot be distinguished from an error, show a neutral
message that the action did not complete rather than inventing a classification.

A method call through send and an incoming event are different actions. Find event
descriptions in the called method's article or the [game lifecycle](https://dev.vk.ru/en/games/how-to/handle-minimize-and-restore-events).
For example, receive ViewHide/ViewRestore through subscribe; do not send them
through send. Separate articles may not exist for every incoming event.
Mark an unavailable capability description not_verified and continue confirmed
SDK work, including Init.

## Apply integration requirements

1. Complete VKWebAppInit before other calls following [setup instructions](project-setup.md).
2. After Init, check each invoked method with `await bridge.supportsAsync(method)`. On false or a check error, do not call it; explain unavailability or offer a suitable action. supports is deprecated.
3. Use one implementation with support checks. Split by platform/client only where parameters or method behavior differ.
4. Update the interface according to the documented response meaning. A fulfilled Promise may confirm only opening a dialog or starting an operation.
5. Subscribe to required events before calling. Unsubscribe using the same function when the handler is no longer needed. Do not send incoming events as commands through send.
6. If a result arrives through both a Promise and an event, do not perform the action twice. Without a request identifier, prevent ambiguous concurrent operations.
7. On cancellation/error, stop waiting and preserve user data. Lack of confirmation does not mean success; retry only when safe.

## Account for changes while waiting

A late response must not replace new input or declare a newer data version saved.
Confirmation applies to the submitted snapshot. Merge values using explicit
per-field application rules. Check data and status with the
[late response workflow](testing.md#check-late-responses).

## Check the user outcome

- For storage, check serialization, documented limits, writes, and subsequent reads through application functions. Do not save the whole state every game frame.
- For media, check file/URL access from Russia, format, and target client support. An open dialog does not confirm delivery of a file.
- For social features, check data, the current social network's URL, and behavior on refusal. Do not use game methods in a mini app without confirming applicability.
- If a nested API call is involved, perform the [API method check](vk-api.md).

After changing call or event-handler behavior, save and run an application feature
test using project mocks or [bridge-simulator](testing.md). Check success,
cancellation/error, and lack of support; add stage checks if the method sends
multiple confirmations. For purchases, rewards, and data saving, also verify
granting or writing the result: a Bridge call is insufficient.
