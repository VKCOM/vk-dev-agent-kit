# Export and technical checks

The helpers operate on one file. A manifest for a complete set is unnecessary.
Node.js 20.9+ is required. Set `SKILL_DIR` to the actual installation:

```sh
SKILL_DIR="<installed vk-mini-apps-publication-assets folder>"
```

For images, install the package's declared `sharp` dependency:

```sh
npm ci --prefix "$SKILL_DIR" --omit=dev
```

Copy and Lottie checks need no dependencies. Video requires `ffprobe` and `ffmpeg`
in PATH. Use an existing installation; a missing tool does not establish an
asset defect. Installation must not change the application's dependencies.

## Image export

Example for a large snippet from the [mini app design article](https://dev.vk.ru/en/mini-apps/settings/general/design).
For another field, replace dimensions with those in its article:

```sh
node "$SKILL_DIR/scripts/export-image.mjs" \
  --file release/snippet.source.svg --out release/snippet.png \
  --width 1120 --height 630 --fit exact
```

- `exact` requires matching source and export aspect ratios.
- `contain` preserves the whole image and adds padding; explicitly specify
  `--background '#ffffff'` or `--background transparent`.
- `cover` preserves proportions and crops edges; choose it after assessing the composition.

Output is PNG or JPEG according to its extension. JPEG replaces transparency
with the background, white by default. SVG is rendered and raster input decoded;
animated/multipage sources require selecting a frame separately.
Existing output files are not overwritten. Raster enlargement is marked
`upscaled: true`; check its quality visually. SVG fonts must be available to the
renderer or converted to paths. The source remains unchanged.

## File checks

Pass limits from the article you read or the target form. The examples below
refer to different fields and do not define a universal set:

```sh
node "$SKILL_DIR/scripts/check.mjs" image --file release/snippet.png \
  --width 1120 --height 630 --formats png,jpeg,gif

node "$SKILL_DIR/scripts/check.mjs" copy --file release/short-description.txt \
  --max-chars 128

node "$SKILL_DIR/scripts/check.mjs" lottie --file release/launch.json \
  --width 96 --height 96 --max-bytes 24000

node "$SKILL_DIR/scripts/check.mjs" video --file release/promo.mp4
```

For kilobyte limits, check how the target field defines them; the Lottie example's
24000 bytes is a conservative budget. The [launch screen article](https://dev.vk.ru/en/development/launch/lottie)
defines Lottie dimensions and size budget; [mini app information](https://dev.vk.ru/en/mini-apps/settings/general/information)
defines short description length. Do not apply those values to other fields.

| Mode | Checks and parameters |
| --- | --- |
| `image` | Full decoding, exact `--width` and `--height`, allowed `--formats` from `png,jpeg,gif`; file size through `--max-bytes` |
| `copy` | Length in Unicode code points; required `--max-chars`, optional `--min-chars`, `--single-line`, and `--max-bytes` |
| `lottie` | UTF-8 JSON, basic composition fields, `--width`, `--height`, optional `--max-bytes` |
| `video` | Metadata and decoding of the same video stream, excluding attached cover art; field-dependent `--width`, `--height`, `--codec`, `--min-seconds`, `--max-seconds`, `--max-bytes` |

Text is measured as stored: spaces, BOM, and file newlines count too.
UTF-16 units are also reported. These counts differ for characters outside the
BMP; compare the form's counter if it counts differently. The helper itself does
not prohibit emoji, paragraphs, or Markdown: check suitability for the field.

Exit code `0` / `pass` means the listed technical checks passed.
Code `1` / `fail` means a supplied limit was violated, the file is damaged, or the
invocation is invalid. Code `2` / `not_verified` means a tool is unavailable,
the check timed out, or the selected video's duration could not be determined.
Video decoding has a 60-second time limit; if exceeded,
use a longer check through the project's tools. Image decoding has a technical
64-million-pixel limit; this is not a VK requirement. Use another tool if exceeded.

The JSON response lists facts and completed checks. Assess overall readiness,
grammar, content rights, layer visibility, animation smoothness, audio, and
dashboard acceptance separately. Video checks decode the selected video stream,
excluding attached cover art. Duration comes from that stream's metadata rather
than the duration of the whole container, which may be determined by audio.
Structural Lottie checks do not replace a player or client compatibility checks.
