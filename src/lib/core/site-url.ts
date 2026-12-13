export const DEFAULT_SITE_URL = 'https://hectorcreative.dev/';

/**
 * Resolves the canonical site origin from `SITE_URL`. Falls back to the default when the value is
 * missing, not a valid http(s) URL, so a bad deploy variable never breaks the build.
 */
export function resolveSiteUrl(raw: string | undefined = process.env.SITE_URL): string {
  const value = raw?.trim();
  if (!value) return DEFAULT_SITE_URL;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return DEFAULT_SITE_URL;
    url.pathname = url.pathname.replace(/\/*$/, '/');
    url.search = '';
    url.hash = '';
    return url.href;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/** Temporary validation deploys (Railway) set `ROBOTS_NOINDEX=true` to stay out of search engines. */
export function isNoindex(raw: string | undefined = process.env.ROBOTS_NOINDEX): boolean {
  return raw === 'true';
}
