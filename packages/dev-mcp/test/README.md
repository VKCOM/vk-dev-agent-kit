# Тесты

Из корня `vk-dev-agent-kit`:

```bash
yarn verify
yarn test
```

`verify` проверяет форматирование, TypeScript, сборку, скиллы и тесты.
`test` собирает MCP и запускает все тесты.

Отдельные наборы из `packages/dev-mcp`:

```bash
yarn test:unit
yarn test:component
yarn test:integration
yarn test:auth
```

- `unit` — функции и конфигурация.
- `component` — сервисы с подменой внешних зависимостей.
- `integration` — MCP-инструменты, скиллы, запуск CLI и межпроцессные блокировки авторизации.

Тестам не нужны аккаунт VK и доступ к реальному Keychain.
Запуск через `tsx` требует локального IPC-сокета.
