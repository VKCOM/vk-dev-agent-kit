# Lottie launch screen icon

Read [launch screen](https://dev.vk.ru/en/development/launch/lottie) and Design for
[games](https://dev.vk.ru/en/games/settings/general/design) or
[mini apps](https://dev.vk.ru/en/mini-apps/settings/general/design).
Take dimensions, file size, and compatibility conditions from the article.
Launch screen animation does not replace VKWebAppInit and in-app loading handling.

1. Use the static icon's main symbol, palette, and proportions. Adapt an existing
   source when available. Choose the background with the dashboard's separate
   background color in mind to avoid two mismatched backgrounds.
2. Prepare Lottie using an available editor, exporter, or code for simple vector
   animation. Save an editable source. Prefer simple shapes and few keyframes;
   check effect support against the article.
3. If animation is needed, make a calm loop and inspect several cycles. Equal
   first and last keyframe values do not prove smoothness: 0→360 rotation can
   loop seamlessly, while identical values can still produce a jerk.
4. Run the [JSON and parameter check](tools.md). Then open the file in an
   available Lottie player with the target client in mind. Use local previews
   for private materials; do not upload them to an external service unnecessarily.
5. Inspect the beginning, middle, last displayed frame, and loop transition.
   Check symbol visibility, layer order, clipping, and background at small size.
   If an iOS issue occurs, apply the article's `ddd` recommendation and preview again.

Do not generalize observations about a particular loader, such as ASCII names,
rounded coordinates, or exporter fields, into VK-wide requirements.
Deliver JSON, source, and preview/frames with the rendering engine identified.
Without dashboard or client checks, their compatibility remains `not_verified`.
