# Product screenshots

Read screenshot requirements in Design for [games](https://dev.vk.ru/en/games/settings/general/design)
or [mini apps](https://dev.vk.ru/en/mini-apps/settings/general/design).
Take display environment settings from Display for [games](https://dev.vk.ru/en/games/settings/general/display)
or [mini apps](https://dev.vk.ru/en/mini-apps/settings/general/display).

1. Run the publication build using its normal workflow. Record the revision,
   command, and actual URL. If only another version is available, state that.
2. Choose screens showing the benefit, main action, and result. Take the count
   and orientation from the article and request; do not mandate three shots or
   portrait only. For plugins, distinguish administrators from subscribers using
   test communities and users.
3. Prepare consistent test data. Follow the real interface flow. Do not inject
   fictional results into the DOM for a screenshot or use personal data.
4. Set the CSS viewport for the target environment. Physical screenshot size also
   depends on deviceScaleFactor: 300×600 CSS at 2× yields 600×1200 pixels, for
   example. This illustrates the calculation, not a required viewport for every
   product. If the desired size requires an unrepresentative layout, choose
   another allowed capture mode instead of stretching a finished image.
5. Wait for fonts, images, and action results. Remove debugging tools and temporary
   notices. Capture the viewport; a long full-page image does not replace a device
   screen. Do not hide real feature limitations.
6. Check [file formats and dimensions](tools.md) and open every screenshot.
   Verify that the claimed result is visible, controls are not clipped, and the
   interface is readable and free of private data.

Save files in display order. Record screen and state → file, version/URL, CSS
viewport, scale, physical dimensions, test data, and client alongside them.
Browser emulation does not verify appearance in a native client. If the app
cannot run, report the cause and mark capture `not_verified`; continue with other
requested materials where possible.
