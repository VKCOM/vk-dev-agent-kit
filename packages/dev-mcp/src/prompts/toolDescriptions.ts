export const AUTH_LOGIN_TEXT = {
  title: 'Sign in to VK in a browser',
  description:
    'Show the user authorizationUrl and ask them to open it in the browser and profile for ' +
    'their intended VK account. If needed, sign in first, then approve application access. ' +
    'The MCP process completes sign-in independently while it remains running. ' +
    'Call vk_auth_status to check progress. The tool never returns the token.',
};

export const AUTH_STATUS_TEXT = {
  title: 'Check VK sign-in status',
  description:
    'Read local sign-in status without exposing the token. wait_seconds, up to 25, waits for ' +
    'a status change. Cancelling this wait does not cancel sign-in. ' +
    'authorized does not verify token validity with VK.',
};

export const SEARCH_DOCS_TEXT = {
  title: 'Search VK developer documentation',
  description:
    'Search articles and API methods in dev.vk.ru documentation. ' +
    'Pass a result page_id to vk_docs_get_page to read the full page.',
  query: 'Search query',
  language:
    'Documentation language; defaults to en. Use ru only when Russian source text is requested or needed.',
  offset: 'Pagination offset',
};

export const GET_PAGE_TEXT = {
  title: 'Read a full VK documentation page',
  description:
    'Return an article or API method reference as Markdown. Use a known documentation ' +
    'path or a page_id from vk_docs_search; a search is not required for a known page. ' +
    'dev.vk.ru and dev.vk.com are equivalent; full URLs are normalized to page paths.',
  pageId:
    'Documentation path without the domain or leading language segment. ' +
    'For https://dev.vk.com/ru/method/appWidgets, prefer method/appWidgets. ' +
    'HTTP(S) URLs on dev.vk.ru or dev.vk.com are also accepted; language prefixes, query and fragment are ignored.',
  language:
    'Documentation language; defaults to en regardless of URL/path language prefixes. Set ru explicitly when Russian source text is requested or needed.',
  invalidPage:
    'Provide a non-empty documentation page path or an HTTP(S) URL on dev.vk.ru or dev.vk.com.',
};
