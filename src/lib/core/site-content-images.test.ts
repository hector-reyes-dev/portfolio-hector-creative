// Feature: Las imágenes locales declaradas en el contenido existen en public/
//
// Scenario: cada proyecto y servicio apunta a un archivo real
// Given las rutas `image` de siteContent.projects y siteContent.services
// When se resuelven contra public/
// Then cada ruta corresponde a un archivo existente
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { siteContent } from './site-content';

const publicDir = fileURLToPath(new URL('../../../public/', import.meta.url));

const declared = [...siteContent.projects, ...siteContent.services].map((entry) => entry.image);
const localImages = [...new Set(declared)].filter((image) => !/^(https?:)?\/\//.test(image));

describe('imágenes locales de siteContent', () => {
  it('declara al menos una imagen local', () => {
    expect(localImages.length).toBeGreaterThan(0);
  });

  it.each(localImages)('%s existe en public/', (image) => {
    expect(existsSync(new URL(image.replace(/^\//, ''), `file://${publicDir}`))).toBe(true);
  });
});
