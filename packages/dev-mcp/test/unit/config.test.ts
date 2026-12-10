import { describe, expect, it } from 'vitest';
import { ConfigurationError, loadConfig } from '../../src/config.js';

describe('application configuration', () => {
  it('defaults to the code profile and production API', () => {
    const config = loadConfig({});
    expect(config.auth).toEqual({
      clientId: 54795792,
      keychainService: 'dev-mcp-code-auth',
    });
    expect(config.api.host).toBe('https://api.vk.ru/method/');
  });

  it('applies the configured credential service', () => {
    const config = loadConfig({
      VK_DOCS_MCP_KEYCHAIN_SERVICE: 'custom-credential-service',
    });

    expect(config.auth).toEqual({
      keychainService: 'custom-credential-service',
      clientId: 54795792,
    });
  });

  it.each([
    ['VK_DOCS_MCP_REQUEST_TIMEOUT_MS', '0'],
    ['VK_DOCS_MCP_LOG_LEVEL', 'trace'],
  ])('rejects invalid %s without echoing its value', (name, value) => {
    expect(() => loadConfig({ [name]: value })).toThrow(ConfigurationError);
    try {
      loadConfig({ [name]: value });
    } catch (error) {
      expect((error as Error).message).toContain(name);
      expect((error as Error).message).not.toContain(value);
    }
  });
});
