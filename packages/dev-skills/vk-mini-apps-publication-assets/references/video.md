# Publication video

First identify the display location: a dashboard video field or a separate
promotional video. Read the field description in Design for
[games](https://dev.vk.ru/en/games/settings/general/design) or
[mini apps](https://dev.vk.ru/en/mini-apps/settings/general/design).
If the article does not specify upload method and limits, check the target form.
Do not present a 9:16 social video or 15–30 second duration as a VK requirement.

## Assemble the video

1. Inspect the product. Choose one benefit and a short sequence:
   what it is → main action → visible result → appropriate next step.
2. Record the publication version's interface with test data following the
   [capture rules](screenshots.md). Show gameplay for a game and a useful task
   being completed for a service. Save the original recordings.
3. Edit with an available editor or ffmpeg. Choose frame size, frame rate, codec,
   duration, and audio for the field. Reframe for different aspect ratios so the
   main actions and result remain visible.
4. Add only short, readable captions with verified claims. Include music and
   voiceover as needed for the task, using appropriately licensed materials.
   Check that the video works without sound if its display location plays it muted.

To combine recordings with identical parameters, an ffmpeg concat list can be
used. Save the list and command with the sources. If parameters differ, convert
the recordings to the chosen format first. Editing still screens together is
acceptable for a presentation, but does not demonstrate interaction or gameplay.
Do not call it a gameplay recording.

## Check the result

Run the [technical check](tools.md). It reads metadata and decodes the video
stream but does not judge content. Watch the entire video from start to finish:
transitions, captions, cropping, sound, final frame, and accuracy to the product.
Inspect the first, intermediate, and last frames separately.

Deliver the final video, sources/editing project, and measured parameters.
If rendering is unavailable, save the script and captured screens as intermediate
results. Mark video readiness `not_verified`; screenshots do not replace an MP4.
