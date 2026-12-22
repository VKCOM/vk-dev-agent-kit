# Выпуск @vkontakte/dev-mcp

Из [VK Dev Agent Kit](https://github.com/VKCOM/vk-dev-agent-kit) публикуется
пакет [@vkontakte/dev-mcp](https://www.npmjs.com/package/@vkontakte/dev-mcp).
Корневой workspace и `vk-mini-apps-publication-assets-tools` остаются приватными.

## Настройки публикации

Workflow [Publish @vkontakte/dev-mcp](.github/workflows/publish.yml) запускается
вручную на основной ветке без GitHub environment.
Параметры Trusted Publisher для пакета `@vkontakte/dev-mcp` в npm:

- GitHub organization: `VKCOM`.
- Repository: `vk-dev-agent-kit`.
- Workflow: `publish.yml`.
- Environment: оставить пустым.
- Разрешённое действие: `npm publish`.

Публикация проходит через OIDC с `id-token: write`, публичным доступом
и provenance. Workflow использует Node.js 24 и актуальный npm;
`NPM_TOKEN` и `DEVTOOLS_GITHUB_TOKEN` не требуются.
Подробнее — [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/).

Для нового имени пакета сначала выполните первый выпуск от npm-аккаунта
с правами публикации в `@vkontakte` и двухфакторной аутентификацией:
`npm login`, затем `npm publish ./dev-mcp.tgz --access public` для проверенного
архива из шагов ниже. После создания пакета настройте Trusted Publisher
для следующих версий.

## Версионирование и changelog

Первый тестовый публичный выпуск — `0.1.0`. После проверки основных пользовательских
сценариев и фиксации публичного интерфейса можно перейти сразу к `1.0.0`.
До `1.0.0` публичный интерфейс может меняться:
новые возможности и несовместимые изменения выпускайте в следующей minor-версии
(`0.2.0`), исправления — в patch-версии (`0.1.1`). Версия `1.0.0` означает
стабильный публичный контракт. После неё несовместимые изменения требуют major-версии,
обратно совместимые возможности — minor-версии, исправления — patch-версии.

Ведите [CHANGELOG.md](CHANGELOG.md) в корне репозитория. Для каждой версии нужна
одна секция `## [X.Y.Z]` с непустым списком изменений для пользователей MCP и скиллов.
К заголовку можно добавить дату: `## [X.Y.Z] - YYYY-MM-DD`.

`yarn verify`, упаковка через `prepack` и проверка npm-архива требуют запись
для версии из `packages/dev-mcp/package.json`. Без неё workflow публикации
останавливается. Changelog включается в npm-пакет при сборке; меняйте его
только в корне репозитория. Сам npm не проверяет changelog: публикация готового
архива вне workflow обходит проверки репозитория.

## Выпуск версии

1. Измените `version` в `packages/dev-mcp/package.json` отдельным pull request.
   Используйте версию, которой ещё нет в npm. В том же PR добавьте в `CHANGELOG.md`
   секцию с этим номером и опишите изменения MCP и поставляемых скиллов.
   Обновите тот же номер в `server.json`: в `version` и `packages[0].version`.
2. Проверьте проект и пакет из корня репозитория:

   ```bash
   yarn install --frozen-lockfile
   yarn verify
   yarn workspace @vkontakte/dev-mcp pack --filename ../../dev-mcp.tgz
   node .github/actions/validation/check-package.cjs
   ```

   `prepack` проверяет changelog и собирает сервер со скиллами. Проверка архива
   подтверждает имя `@vkontakte/dev-mcp`, версию, публичный доступ, CLI, README,
   MIT LICENSE, актуальный changelog и наличие каждого скилла из исходного каталога.

3. После слияния запустите **Actions → Publish @vkontakte/dev-mcp → Run workflow**
   на основной ветке. Workflow повторит проверки и опубликует проверенный
   `dev-mcp.tgz` в npm. Версия, коммиты и теги автоматически не меняются.
4. Проверьте опубликованную версию и запуск CLI:

   ```bash
   npm view @vkontakte/dev-mcp version
   npx -y @vkontakte/dev-mcp --version
   npx -y @vkontakte/dev-mcp --help
   ```

   Подключение сервера и вход в VK описаны в
   [README пакета](packages/dev-mcp/README.md). MCP предоставляет скиллы клиентам
   с поддержкой Skills over MCP; отдельная установка описана в
   [README скиллов](packages/dev-skills/README.md).

## MCP Registry

[server.json](server.json) описывает сервер для официального MCP Registry.
Его `name` должен совпадать с `mcpName` в опубликованном npm-пакете:
`io.github.VKCOM/dev-mcp`. Для первого добавления выпустите новую npm-версию
с этим маркером.

После публикации npm-пакета установите `mcp-publisher` и войдите с правами
на namespace VKCOM по [инструкции реестра](https://modelcontextprotocol.io/registry/quickstart).
Затем выполните:

```bash
mcp-publisher validate server.json
mcp-publisher publish server.json
```

Это отдельная операция: наличие файлов в GitHub ещё не регистрирует сервер.
