# VK Dev Agent Kit

Исходники MCP-сервера документации VK и скиллов для ИИ-агентов.
Используйте их при разработке мини-приложений, игр, плагинов сообществ
и интеграций с VK API.

## Установка

Для MCP нужен Node.js 20.20+, для установщика скиллов — Node.js 22.20+.

**MCP.** Добавьте сервер в настройки MCP-клиента:

```json
{
  "mcpServers": {
    "vk-dev-mcp": {
      "command": "npx",
      "args": ["-y", "@vkontakte/dev-mcp@latest", "serve"]
    }
  }
}
```

**Скиллы.** MCP предоставляет скиллы клиентам с поддержкой Skills over MCP.
Для отдельной установки выполните команду из каталога своего приложения:

```bash
npx skills@latest add VKCOM/vk-dev-agent-kit
```

## [Документация: Разработка с ИИ-агентами](https://dev.vk.ru/ru/ai-development)

Подключение MCP, установка скиллов, примеры задач и ответы на вопросы — на dev.vk.ru.

- [@vkontakte/dev-mcp в npm](https://www.npmjs.com/package/@vkontakte/dev-mcp) — MCP-сервер поиска и чтения документации.
- [Скиллы](packages/dev-skills) — инструкции и проверки для интеграции SDK, безопасности, монетизации и публикации.

## Участие в проекте

- [Внести изменения](CONTRIBUTING.md)
- [История версий](CHANGELOG.md)
- [Выпустить версию](PUBLISHING.md)
- [Сообщить об ошибке или предложить улучшение](https://github.com/VKCOM/vk-dev-agent-kit/issues)
- [MIT](LICENSE)

Другие инструменты VK: [VK Bridge](https://github.com/VKCOM/vk-bridge),
[VKUI](https://github.com/VKCOM/VKUI),
[Create VK Mini App](https://github.com/VKCOM/create-vk-mini-app),
[VK Mini Apps Deploy](https://github.com/VKCOM/vk-miniapps-deploy).
