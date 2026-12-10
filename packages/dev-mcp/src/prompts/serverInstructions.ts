import { packageInfo } from '../packageInfo.js';

export const SERVER_INSTRUCTIONS =
  'Search and read VK developer documentation. dev.vk.ru and dev.vk.com are equivalent.\n\n' +
  `${packageInfo.name} version: ${packageInfo.version}. Once per session, check ` +
  '`npm view @vkontakte/dev-mcp@latest version`; if a newer version is available, ' +
  'suggest updating and restarting MCP. Continue if the check is unavailable.\n\n' +
  'If a page URL or path is known, call vk_docs_get_page directly; otherwise use ' +
  'vk_docs_search, then read a result with vk_docs_get_page. Read the full page before ' +
  'answering detailed questions about API parameters or behavior.\n\n' +
  'Both tools default to English regardless of URL/path or conversation language. ' +
  'Set lang to ru only for an explicit request for Russian source text or when exact ' +
  'Russian wording is needed.\n\n' +
  'When VK sign-in is required, call vk_auth_login, show authorizationUrl, and check ' +
  'vk_auth_status. After sign-in, retry the documentation request. Never ask users to ' +
  'paste access tokens into chat.';
