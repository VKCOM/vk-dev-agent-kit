# Как внести изменения

Принимаем исправления MCP-сервера, скиллов и документации. Задачи и предложения —
в [Issues](https://github.com/VKCOM/vk-dev-agent-kit/issues), изменения — через
pull request в [VKCOM/vk-dev-agent-kit](https://github.com/VKCOM/vk-dev-agent-kit).

## Подготовка окружения

Нужны Git, Node.js 20.20+ и Yarn Classic 1.22.19. Для разработки рекомендуем
Node.js 24 из `.nvmrc`; установщик `npx skills` требует Node.js 22.20+.

Создайте fork репозитория и склонируйте его:

```bash
git clone https://github.com/YOUR_USERNAME/vk-dev-agent-kit.git
cd vk-dev-agent-kit
yarn install --frozen-lockfile
yarn build
```

## Структура проекта

- `packages/dev-mcp` — MCP-сервер на TypeScript, авторизация и тесты.
- `packages/dev-skills` — единственный источник скиллов, references, scripts и assets.
- `scripts/prepare-mcp-skills.mjs` — валидация и копирование скиллов в npm-пакет.
- `.github` — GitHub Actions, владельцы кода и шаблоны обращений.

`packages/dev-mcp/dist` генерируется при сборке. Меняйте исходники скиллов
в `packages/dev-skills`, затем пересобирайте пакет.

## Разработка и проверка

```bash
yarn dev
yarn verify
```

`yarn dev` запускает MCP по stdio в режиме наблюдения за изменениями.
Для проверки своих изменений выполните `yarn build` и подключите собранный
сервер в настройках MCP-клиента: команда `node`, аргументы
`["/absolute/path/to/vk-dev-agent-kit/packages/dev-mcp/dist/cli.js", "serve"]`.
После пересборки переподключите клиент.
Сведения о наборах тестов — в [test/README.md](packages/dev-mcp/test/README.md).

`yarn verify` проверяет форматирование, changelog, каталог скиллов, TypeScript, сборку и тесты.
Для форматирования корневых документов и CI используйте Prettier; для пакета:

```bash
yarn workspace @vkontakte/dev-mcp format
```

При изменении функциональности добавляйте или обновляйте тесты, которые проверяют
поведение пользователя. Тесты CI работают с локальными mock-серверами и
изолированным хранилищем: аккаунт VK и токены для них не нужны.

При изменении скилла сохраните его английский язык и структуру `SKILL.md`,
проверьте ссылки на актуальную документацию, запустите `yarn skills:check`
и проверьте затронутый сценарий. Не добавляйте сгенерированный `dist`, локальные
настройки агента или `node_modules`.

При подготовке выпуска обновите версию MCP-пакета и добавьте соответствующую
запись в [CHANGELOG.md](CHANGELOG.md). Описывайте изменения MCP и скиллов,
которые затрагивают пользователей. Правила версионирования — в [PUBLISHING.md](PUBLISHING.md).

## Сообщение об ошибке и pull request

Перед созданием issue проверьте, не описана ли проблема ранее. Укажите версию
или commit, имя скилла или MCP-инструмента, агента, операционную систему,
шаги воспроизведения и ожидаемый результат. Удалите токены и персональные данные
из примеров и логов.

Для pull request опишите проблему, поведение после изменения и результаты
`yarn verify`. Укажите изменение совместимости, если затронуты настройки клиента,
имена инструментов, авторизация или поведение скиллов. Небольшие PR проще проверить;
незавершённые изменения отправляйте как draft.

## GitHub Actions

| Workflow                                                    | Когда запускается                                                                           | Что выполняет                                                                                              |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| [Pull Request](.github/workflows/pull_request.yml)          | Создание, обновление и повторное открытие PR, включая PR из fork; push в `main` и `master`. | `yarn verify` на Node.js 20.20.0, 22 и 24; упаковка и проверка npm-архива; сохранение архива как artifact. |
| [Publish @vkontakte/dev-mcp](.github/workflows/publish.yml) | Ручной запуск на основной ветке.                                                            | Проверки и упаковка, затем публикация `@vkontakte/dev-mcp` в npm через OIDC с provenance.                  |

Общие шаги вынесены в composite actions: [setup](.github/actions/setup/action.yml)
устанавливает Node.js, Yarn и зависимости; [validation](.github/actions/validation/action.yml)
запускает проверки и проверяет состав архива. Dependabot раз в неделю создаёт
PR с обновлениями npm-зависимостей и GitHub Actions.

Сохранённый [GitLab CI](.gitlab-ci.yml) выполняет `yarn verify` и упаковку
на тех же версиях Node.js при push в ветку. Отдельный MR pipeline
для `merge_request_event` не настроен.

Изменения workflow проверяйте в отдельном PR.
Порядок выпуска — в [PUBLISHING.md](PUBLISHING.md).
