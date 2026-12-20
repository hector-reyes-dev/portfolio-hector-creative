// Feature: SEO técnico y metadatos de la v1
// @vitest-environment node
//
// Scenario: la home emite canonical, Open Graph, Twitter Card, íconos y JSON-LD
// Scenario: ROBOTS_NOINDEX=true añade meta robots noindex y robots.txt con Disallow: /
// Scenario: robots.txt estándar permite rastreo y apunta al sitemap-index.xml
// Scenario: SITE_URL inválida o ausente cae al dominio por defecto
// Scenario: favicon.svg y og-image.png existen en public/

import { existsSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import HomePage from '../../pages/index.astro';
import NotFoundPage from '../../pages/404.astro';
import { GET as robots } from '../../pages/robots.txt';
import { buildJsonLd } from './seo';
import { DEFAULT_SITE_URL, isNoindex, resolveSiteUrl } from './site-url';

const SITE = 'https://hectorcreative.dev/';

async function renderPage(component: typeof HomePage | typeof NotFoundPage): Promise<string> {
  const container = await AstroContainer.create({ astroConfig: { site: SITE } as never });
  return container.renderToString(component, { request: new Request(SITE) });
}

const renderHome = () => renderPage(HomePage);
const render404 = () => renderPage(NotFoundPage);

const meta = (html: string, attr: 'name' | 'property', key: string): string | undefined =>
  new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`).exec(html)?.[1];

const countMatches = (html: string, pattern: RegExp): number => html.match(pattern)?.length ?? 0;

const FAVICON_SVG = /<link rel="icon" href="\/favicon\.svg" type="image\/svg\+xml">/g;
const FAVICON_PNG = /<link rel="icon" href="\/assets\/branding\/logo\.png" type="image\/png">/g;
const ROBOTS_META = /<meta name="robots" content="[^"]*">/g;

afterEach(() => {
  delete process.env.ROBOTS_NOINDEX;
});

describe('head de la home', () => {
  let html: string;

  beforeAll(async () => {
    html = await renderHome();
  });

  it('emite canonical, Open Graph y Twitter Card con URLs absolutas', () => {
    expect(html).toContain(`<link rel="canonical" href="${SITE}">`);
    expect(meta(html, 'property', 'og:type')).toBe('website');
    expect(meta(html, 'property', 'og:url')).toBe(SITE);
    expect(meta(html, 'property', 'og:image')).toBe(`${SITE}og-image.png`);
    expect(meta(html, 'property', 'og:locale')).toBe('es_MX');
    expect(meta(html, 'property', 'og:site_name')).toBe('Héctor Reyes');
    expect(meta(html, 'property', 'og:title')).toContain('Héctor Reyes');
    expect(meta(html, 'property', 'og:description')).toBeTruthy();
    expect(meta(html, 'name', 'twitter:card')).toBe('summary_large_image');
    expect(meta(html, 'name', 'twitter:title')).toBeTruthy();
    expect(meta(html, 'name', 'twitter:description')).toBeTruthy();
    expect(meta(html, 'name', 'twitter:image')).toBe(`${SITE}og-image.png`);
  });

  it('declara favicon SVG con fallback PNG y no indexa por defecto', () => {
    expect(countMatches(html, FAVICON_SVG)).toBe(1);
    expect(countMatches(html, FAVICON_PNG)).toBe(1);
    expect(countMatches(html, ROBOTS_META)).toBe(0);
  });

  it('incluye JSON-LD parseable con Person y WebSite reales', () => {
    const raw = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)?.[1];
    const data = JSON.parse(raw ?? '');
    const types = data['@graph'].map((node: { '@type': string }) => node['@type']);
    expect(types).toEqual(['Person', 'WebSite']);
    expect(data['@graph'][0]).toMatchObject({ name: 'Héctor Reyes', jobTitle: 'Product AI Engineer · Senior Product Engineer' });
  });

  it('con ROBOTS_NOINDEX=true añade una sola meta noindex, nofollow', async () => {
    process.env.ROBOTS_NOINDEX = 'true';
    const stagingHtml = await renderHome();
    expect(countMatches(stagingHtml, ROBOTS_META)).toBe(1);
    expect(stagingHtml).toContain('<meta name="robots" content="noindex, nofollow">');
  });
});

describe('head de la 404', () => {
  it('emite un solo par de íconos y una sola directiva noindex', async () => {
    const html = await render404();
    expect(countMatches(html, FAVICON_SVG)).toBe(1);
    expect(countMatches(html, FAVICON_PNG)).toBe(1);
    expect(countMatches(html, ROBOTS_META)).toBe(1);
    expect(meta(html, 'name', 'robots')).toBe('noindex');
  });

  it('con ROBOTS_NOINDEX=true emite una sola meta noindex, nofollow', async () => {
    process.env.ROBOTS_NOINDEX = 'true';
    const html = await render404();
    expect(countMatches(html, ROBOTS_META)).toBe(1);
    expect(meta(html, 'name', 'robots')).toBe('noindex, nofollow');
  });
});

describe('JSON-LD', () => {
  it('sameAs usa perfiles públicos sin CV ni WhatsApp', () => {
    const { sameAs } = buildJsonLd(new URL(SITE))['@graph'][0] as { sameAs: string[] };
    expect(sameAs).toContain('https://github.com/hector-reyes-dev');
    expect(sameAs.join()).not.toMatch(/drive\.google|wa\.me/);
  });
});

describe('robots.txt', () => {
  const call = () => robots({ site: new URL(SITE) } as never) as Promise<Response> | Response;

  it('permite rastreo y apunta al sitemap', async () => {
    const body = await (await call()).text();
    expect(body).toContain('User-agent: *\nAllow: /');
    expect(body).toContain(`Sitemap: ${SITE}sitemap-index.xml`);
  });

  it('con ROBOTS_NOINDEX=true bloquea todo', async () => {
    process.env.ROBOTS_NOINDEX = 'true';
    const body = await (await call()).text();
    expect(body).toContain('Disallow: /');
    expect(body).not.toContain('Allow: /');
    expect(body).not.toContain('Sitemap');
  });
});

describe('configuración', () => {
  it('SITE_URL ausente o inválida usa el dominio por defecto; válida se normaliza', () => {
    expect(resolveSiteUrl(undefined)).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl('no es url')).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl('ftp://x.dev')).toBe(DEFAULT_SITE_URL);
    expect(resolveSiteUrl('https://staging.example.app')).toBe('https://staging.example.app/');
  });

  it('isNoindex solo acepta "true"', () => {
    expect(isNoindex('true')).toBe(true);
    expect(isNoindex('false')).toBe(false);
    expect(isNoindex(undefined)).toBe(false);
  });

  it('los assets de marca existen', () => {
    for (const file of ['favicon.svg', 'og-image.png']) {
      expect(existsSync(new URL(`../../../public/${file}`, import.meta.url))).toBe(true);
    }
  });
});
