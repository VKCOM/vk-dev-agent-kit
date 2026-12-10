import { LOOPBACK_HOSTNAMES } from '../constants.js';

export function parseServiceUrl(rawUrl: string): URL {
  const url = new URL(rawUrl);
  const usesLocalHttp = url.protocol === 'http:' && LOOPBACK_HOSTNAMES.has(url.hostname);
  const hasUnexpectedParts = Boolean(url.username || url.password || url.search || url.hash);

  if ((!usesLocalHttp && url.protocol !== 'https:') || hasUnexpectedParts) {
    throw new Error('Invalid API service URL.');
  }

  if (!url.pathname.endsWith('/')) {
    url.pathname += '/';
  }

  return url;
}
