import type { APIRoute } from 'astro';
import { isNoindex } from '@lib/core/site-url';

export const GET: APIRoute = ({ site }) => {
  const lines = isNoindex()
    ? ['User-agent: *', 'Disallow: /']
    : ['User-agent: *', 'Allow: /', '', `Sitemap: ${new URL('sitemap-index.xml', site).href}`];

  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' }
  });
};
