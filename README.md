# VK Dev Agent Kit

Официальный MCP-сервер документации VK
([@vkontakte/dev-mcp](https://www.npmjs.com/package/@vkontakte/dev-mcp)) и скиллы
для разработки VK Mini Apps, игр и интеграций с VK API.

Используйте их при разработке мини-приложений, игр, плагинов сообществ
и интеграций с VK API.

- **MCP-сервер** позволяет агенту находить и читать актуальную документацию
  dev.vk.ru, а также получать скиллы для разработки.
- **Скиллы** содержат инструкции для выполнения задач и проверки результата.

Скиллы можно установить отдельно или получать через MCP в клиентах
с поддержкой Skills over MCP.

## Скиллы

| Скилл                                                                                    | Для чего                                                                  |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [vk-mini-apps-roadmap](packages/dev-skills/vk-mini-apps-roadmap)                         | Планирование пути от идеи или существующего проекта до запуска.           |
| [vk-mini-apps-sdk-integration](packages/dev-skills/vk-mini-apps-sdk-integration)         | Подключение SDK, запуск и перенос проекта на VK и OK.                     |
| [vk-mini-apps-launch-security](packages/dev-skills/vk-mini-apps-launch-security)         | Проверка подписи параметров запуска, авторизации и прав доступа.          |
| [vk-mini-apps-monetization](packages/dev-skills/vk-mini-apps-monetization)               | Реклама, покупки и подписки; проверка выдачи наград и приобретений.       |
| [vk-mini-apps-publication-assets](packages/dev-skills/vk-mini-apps-publication-assets)   | Подготовка описаний, иконок, баннеров и других материалов для публикации. |
| [vk-mini-apps-moderation-precheck](packages/dev-skills/vk-mini-apps-moderation-precheck) | Проверка проекта перед модерацией и разбор замечаний.                     |
| [vk-mini-apps-platform-feedback](packages/dev-skills/vk-mini-apps-platform-feedback)     | Подготовка сообщений об ошибках и предложений команде VK.                 |

## Начать работу

**[Подключите MCP и скиллы к своему ИИ-агенту](https://dev.vk.ru/development/mcp)**

Подключение к Cursor, Claude Code, Codex и другим клиентам, установка,
примеры задач и решение проблем — в документации на dev.vk.ru.

## Состав проекта

- [@vkontakte/dev-mcp](packages/dev-mcp) — MCP-сервер, доступный также
  [в npm](https://www.npmjs.com/package/@vkontakte/dev-mcp).
- [VK Mini Apps Skills](packages/dev-skills) — набор скиллов для разработки.
- [Каталог скиллов на skills.sh](https://www.skills.sh/vkcom/vk-dev-agent-kit).

## Участие в проекте

- [Внести изменения](CONTRIBUTING.md)
- [История версий](CHANGELOG.md)
- [Выпустить версию](PUBLISHING.md)
- [Сообщить об ошибке или предложить улучшение](https://github.com/VKCOM/vk-dev-agent-kit/issues)
- [MIT](LICENSE)

## Ресурсы

Документация [VK Games](https://dev.vk.ru/games/overview) и [VK Mini Apps](https://dev.vk.ru/mini-apps/overview).

Другие инструменты VK: [VK Bridge](https://github.com/VKCOM/vk-bridge),
[VKUI](https://github.com/VKCOM/VKUI),
[VK Mini Apps Router](https://github.com/VKCOM/vk-mini-apps-router),
[Create VK Mini App](https://github.com/VKCOM/create-vk-mini-app),
[VK Mini Apps Deploy](https://github.com/VKCOM/vk-miniapps-deploy).
