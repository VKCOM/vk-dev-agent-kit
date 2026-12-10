const DOCUMENTATION_HOSTS = new Set(['dev.vk.ru', 'dev.vk.com']);
const URL_SCHEME = /^[a-z][a-z\d+.-]*:/i;

export interface DocumentationPageInput {
  path: string;
}

export function normalizePageInput(value: string): DocumentationPageInput | undefined {
  let path = value.trim();
  if (URL_SCHEME.test(path) || path.startsWith('//')) {
    let url: URL;
    try {
      url = new URL(path.startsWith('//') ? `https:${path}` : path);
    } catch {
      return undefined;
    }

    if (
      !['https:', 'http:'].includes(url.protocol) ||
      !DOCUMENTATION_HOSTS.has(url.hostname) ||
      url.username ||
      url.password ||
      url.port
    ) {
      return undefined;
    }
    path = url.pathname;
  }

  path = path.split(/[?#]/, 1)[0]!.replace(/^\/+|\/+$/g, '');
  const prefix = path.split('/', 1)[0];
  if (prefix === 'ru' || prefix === 'en') {
    path = path.slice(prefix.length).replace(/^\/+/, '');
  }

  if (!path || URL_SCHEME.test(path) || /[\s\\]/.test(path)) {
    return undefined;
  }
  return { path };
}
