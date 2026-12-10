# VKUI

Before changing code, establish the project's VKUI version and find the appropriate
existing component or hook. Use [VKUI MCP](https://vkui.io/overview/mcp/) and the
[AI documentation map](https://vkui.io/llms.txt); read the relevant article and
example. Documentation must match the project's version: MCP configured with
latest may refer to a different release.

## Integration considerations

Read [VK Mini Apps integration](https://vkui.io/integrations/vk-mini-apps/).
Check what merely adding components does not solve:

- Bridge is integrated separately; subscriptions already handled by bridge-react are not duplicated.
- Theme, adaptivity, and safe insets reach the providers in use. The bottom inset may account for the keyboard; do not apply the same inset twice.
- Platform system buttons do not overlap the interface. For PanelHeader, check the system button area properties in your version.
- With dark mode support, custom backgrounds, text, icons, and modals also change. ConfigProvider alone cannot fix hard-coded colors.
- Language comes from the vk_language received by the project. VKUI's locale property does not translate application copy.
- Errors and confirmations use interface components, without browser alert/confirm.

Check the changed screen at the required size, in light/dark mode, and with the
keyboard when inputs are present. For screen transitions, continue to [navigation](navigation.md).
