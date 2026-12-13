// Feature: Página 404 del sitio estático
// @vitest-environment node
//
// Scenario: Mostrar el aviso de página no encontrada
// Given la página 404 renderizada con BaseLayout
// When el visitante llega a una URL inexistente
// Then ve un único h1 «Página no encontrada» con el párrafo exacto
// And un único enlace «Volver al inicio» que apunta a «/»
// And no se renderiza el dock ni el enlace de salto

import { readFileSync } from 'node:fs';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { beforeAll, describe, expect, it } from 'vitest';
import NotFoundPage from '../../pages/404.astro';

const CSS = readFileSync(new URL('../../styles/portfolio/not-found.css', import.meta.url), 'utf8');

let html = '';

beforeAll(async () => {
  const container = await AstroContainer.create();
  html = await container.renderToString(NotFoundPage);
});

describe('página 404', () => {
  it('renderiza un único h1 con el texto exacto', () => {
    expect(html.match(/<h1[\s>]/g)).toHaveLength(1);
    expect(/<h1[^>]*class="[^"]*\bsection-title\b[^"]*"[^>]*>\s*Página no encontrada\s*<\/h1>/.test(html)).toBe(true);
  });

  it('usa el párrafo lead con el copy exacto', () => {
    expect(/<p[^>]*class="[^"]*\blead\b[^"]*"[^>]*>\s*El enlace no corresponde a ninguna página de este sitio\.\s*<\/p>/.test(html)).toBe(true);
  });

  it('ofrece un único enlace al inicio con nombre visible', () => {
    const links = html.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) ?? [];
    expect(links).toHaveLength(1);
    expect(/<a[^>]*href="\/"[^>]*class="[^"]*\bbtn\b[^"]*\bbtn--accent\b[^"]*"[^>]*>\s*Volver al inicio\s*<\/a>/.test(html)
      || /<a[^>]*class="[^"]*\bbtn\b[^"]*\bbtn--accent\b[^"]*"[^>]*href="\/"[^>]*>\s*Volver al inicio\s*<\/a>/.test(html)).toBe(true);
  });

  it('muestra la etiqueta 404 dentro de .container y un solo main', () => {
    expect(/<div[^>]*class="[^"]*\bcontainer\b/.test(html)).toBe(true);
    expect(html.match(/<main[\s>]/g)).toHaveLength(1);
    expect(/>\s*404\s*</.test(html)).toBe(true);
  });

  it('no incluye dock ni skip-link', () => {
    expect(html).not.toContain('skip-link');
    expect(html).not.toMatch(/class="[^"]*\bdock\b/);
    expect(html).not.toContain('data-dock');
  });

  it('fija las separaciones de 8, 10 y 24px y usa solo tokens existentes', () => {
    expect(CSS).toMatch(/\.not-found__label[^}]*margin-bottom:\s*8px/);
    expect(CSS).toMatch(/\.not-found__title[^}]*margin-bottom:\s*10px/);
    expect(CSS).toMatch(/\.not-found__action[^}]*margin-top:\s*24px/);
    expect(CSS).toMatch(/\.not-found__label[^}]*font-size:\s*12\.5px/);
    expect(CSS).toMatch(/\.not-found__label[^}]*font-weight:\s*600/);
    expect(CSS).toMatch(/\.not-found__label[^}]*color:\s*var\(--accent-ink\)/);
    expect(CSS).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgb\(\s*\d|hsl\(|@keyframes|animation|transition/);
  });
});
