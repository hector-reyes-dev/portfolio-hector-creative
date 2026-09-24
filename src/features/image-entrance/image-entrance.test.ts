// Feature: entrada coordinada de las imágenes de contenido
// @vitest-environment jsdom
//
// Scenario: índices y arranque
// Given imágenes de contenido reales (<img>) y una decorativa aria-hidden
// When initImageEntrance() corre sin movimiento reducido
// Then cada imagen de contenido recibe su índice de stagger en orden de documento y la clase de entrada
// And la decorativa no recibe nada
//
// Scenario: medios visuales role="img"
// Given un medio visual con role="img" (fondo CSS de una tarjeta), uno decorativo
// aria-hidden y un nodo que cumple ambas condiciones (<img role="img">)
// When initImageEntrance() corre sin movimiento reducido
// Then el medio role="img" recibe índice y clase de entrada, en su hueco de orden de documento
// And el decorativo aria-hidden queda fuera, sea <img> o role="img"
// And el nodo que cumple ambas condiciones ocupa un único hueco del stagger, sin duplicados
//
// Scenario: entornos que no la soportan
// Given movimiento reducido, o un entorno sin matchMedia
// When se invoca initImageEntrance()
// Then no toca el DOM, no escucha eventos y no falla
//
// Scenario: replay por foco
// Given la entrada inicial ya corrida
// When la ventana pierde el foco y luego lo recupera
// Then la entrada se repite exactamente una vez, con reinicio limpio de la animación
// And el foco inicial de la página (sin blur previo), scroll, resize y focos repetidos no re-disparan
// And reinicializar no duplica listeners
//
// Harness: matchMedia controlado (jsdom no lo implementa), oyentes de window
// anotados para retirarlos tras cada test, y el contrato CSS leído del archivo
// real de estilos. jsdom no pinta animaciones: la entrada es contrato CSS.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initImageEntrance } from './init';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const RUNNING_CLASS = 'image-entrance--run';
const BOUND_FLAG = 'imageEntranceBound';
/** Tope del stagger, espejo del MAX_STAGGER_INDEX del controlador. */
const STAGGER_CAP = 8;

type RecordedListener = [string, EventListenerOrEventListenerObject];

const STAGGER_PROPERTY = '--image-entrance-index';

/** Índice de stagger que JS escribió como propiedad personalizada inline. */
function staggerIndex(element: HTMLElement): string {
  return element.style.getPropertyValue(STAGGER_PROPERTY);
}

const originalMatchMedia = window.matchMedia;

let windowListeners: RecordedListener[] = [];

function installMatchMedia(matches: Record<string, boolean>): void {
  window.matchMedia = ((media: string) => ({
    matches: matches[media] ?? false,
    media,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {}
  })) as unknown as typeof window.matchMedia;
}

/** Cuatro <img>: tres de contenido en orden de documento y una decorativa. */
function mountImages(): Record<string, HTMLImageElement> {
  document.body.innerHTML = `
    <img id="hero" src="/a.png" alt="Retrato">
    <img id="deco" src="/b.png" alt="" aria-hidden="true">
    <img id="case" src="/c.png" alt="Proyecto">
    <img id="media" src="/d.png" alt="Media">
  `;
  const byId = (id: string): HTMLImageElement => document.getElementById(id) as HTMLImageElement;
  return {
    hero: byId('hero'),
    deco: byId('deco'),
    aCase: byId('case'),
    media: byId('media')
  };
}

beforeEach(() => {
  windowListeners = [];
  const addEventListener = window.addEventListener.bind(window);
  vi.spyOn(window, 'addEventListener').mockImplementation((type, handler) => {
    windowListeners.push([type, handler as EventListenerOrEventListenerObject]);
    addEventListener(type, handler as EventListenerOrEventListenerObject);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  windowListeners.forEach(([type, handler]) => window.removeEventListener(type, handler));
  window.matchMedia = originalMatchMedia;
  delete document.documentElement.dataset[BOUND_FLAG];
  document.body.innerHTML = '';
});

describe('La entrada de imágenes', () => {
  it('asigna el stagger en orden de documento y arranca la entrada', () => {
    installMatchMedia({});
    const images = mountImages();
    initImageEntrance();

    expect(staggerIndex(images.hero)).toBe('0');
    expect(staggerIndex(images.aCase)).toBe('1');
    expect(staggerIndex(images.media)).toBe('2');
    // La decorativa aria-hidden no es contenido: queda fuera del alcance.
    expect(staggerIndex(images.deco)).toBe('');

    [images.hero, images.aCase, images.media].forEach((image) => {
      expect(image.classList.contains(RUNNING_CLASS)).toBe(true);
    });
    expect(images.deco.classList.contains(RUNNING_CLASS)).toBe(false);
  });

  it('incluye los medios visuales role="img", sin duplicados ni aria-hidden', () => {
    installMatchMedia({});
    document.body.innerHTML = `
      <img id="hero" src="/a.png" alt="Retrato">
      <div id="card-media" class="card__media" role="img" aria-label="Proyecto de demostración (ficticio)"></div>
      <div id="deco-media" class="card__media" role="img" aria-label="Decorativo" aria-hidden="true"></div>
      <img id="both" src="/e.png" alt="Ambos" role="img">
      <img id="last" src="/f.png" alt="Última">
    `;
    initImageEntrance();

    const byId = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
    const hero = byId('hero');
    const cardMedia = byId('card-media');
    const decoMedia = byId('deco-media');
    const both = byId('both');
    const last = byId('last');

    // Then el medio visual role="img" participa: recibe índice de stagger y clase de entrada
    // en su hueco de orden de documento, como cualquier <img> de contenido.
    expect(staggerIndex(cardMedia)).toBe('1');
    expect(cardMedia.classList.contains(RUNNING_CLASS)).toBe(true);

    // And el decorativo aria-hidden queda fuera, sea <img> o role="img"
    expect(staggerIndex(decoMedia)).toBe('');
    expect(decoMedia.classList.contains(RUNNING_CLASS)).toBe(false);

    // And el nodo que cumple ambas condiciones (<img role="img">) ocupa un único hueco:
    // los índices restantes no se desplazan, así que ningún nodo entró dos veces.
    expect(staggerIndex(hero)).toBe('0');
    expect(staggerIndex(both)).toBe('2');
    expect(staggerIndex(last)).toBe('3');

    // And en el replay su clase se retira y se vuelve a añadir exactamente una vez.
    const removeSpy = vi.spyOn(both.classList, 'remove');
    const addSpy = vi.spyOn(both.classList, 'add');
    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new Event('focus'));
    expect(removeSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith(RUNNING_CLASS);
    expect(addSpy).toHaveBeenCalledTimes(1);
    expect(addSpy).toHaveBeenCalledWith(RUNNING_CLASS);
  });

  it('no toca nada con movimiento reducido', () => {
    installMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    const images = mountImages();
    initImageEntrance();

    Object.values(images).forEach((image) => {
      expect(staggerIndex(image)).toBe('');
      expect(image.classList.contains(RUNNING_CLASS)).toBe(false);
    });
    expect(document.documentElement.dataset[BOUND_FLAG]).toBeUndefined();

    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new Event('focus'));

    Object.values(images).forEach((image) => {
      expect(image.classList.contains(RUNNING_CLASS)).toBe(false);
    });
  });

  it('es inofensiva sin matchMedia', () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    const images = mountImages();

    expect(() => initImageEntrance()).not.toThrow();

    Object.values(images).forEach((image) => {
      expect(staggerIndex(image)).toBe('');
      expect(image.classList.contains(RUNNING_CLASS)).toBe(false);
    });
  });

  it('repite la entrada solo cuando la ventana recupera el foco tras perderlo', () => {
    installMatchMedia({});
    mountImages();
    initImageEntrance();

    const hero = document.getElementById('hero') as HTMLImageElement;
    const removeSpy = vi.spyOn(hero.classList, 'remove');

    // El foco inicial de la página (sin blur previo) no re-dispara la entrada.
    window.dispatchEvent(new Event('focus'));
    expect(removeSpy).not.toHaveBeenCalled();

    // Ningún evento ajeno al ciclo de foco la toca.
    window.dispatchEvent(new Event('scroll'));
    window.dispatchEvent(new Event('resize'));
    window.dispatchEvent(new Event('visibilitychange'));
    expect(removeSpy).not.toHaveBeenCalled();

    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new Event('focus'));

    expect(removeSpy).toHaveBeenCalledWith(RUNNING_CLASS);
    // Reinicio limpio: la clase vuelve a estar presente tras el replay.
    expect(hero.classList.contains(RUNNING_CLASS)).toBe(true);

    // Un segundo foco sin blur previo no vuelve a disparar.
    window.dispatchEvent(new Event('focus'));
    expect(removeSpy).toHaveBeenCalledTimes(1);
  });

  it('no duplica listeners al reinicializar', () => {
    installMatchMedia({});
    mountImages();
    initImageEntrance();
    initImageEntrance();

    const hero = document.getElementById('hero') as HTMLImageElement;
    const removeSpy = vi.spyOn(hero.classList, 'remove');

    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new Event('focus'));

    expect(removeSpy).toHaveBeenCalledTimes(1);
  });
});

describe('El contrato CSS de la entrada', () => {
  // Bajo jsdom, `import.meta.url` no vale como base de URL: se normaliza a
  // string antes, así que se resuelve con fileURLToPath como el resto de la suite.
  const FEATURE_DIR = dirname(fileURLToPath(`${import.meta.url}`));
  const css = readFileSync(join(FEATURE_DIR, '../../styles/portfolio/image-entrance.css'), 'utf8');

  it('entra sólo con opacidad y transformación, sin tocar el layout', () => {
    expect(css).toContain('@keyframes image-entrance-in');
    expect(css).toContain('from { opacity: 0; transform: translateX(-28px); }');
    expect(css).toContain('to { opacity: 1; transform: none; }');
    // Ni una sola propiedad que recalcule layout en todo el archivo.
    expect(css).not.toMatch(/\b(width|height|margin|padding|top|left|right|bottom)\s*:/);
  });

  it('termina limpio: backwards sostiene la pose inicial del stagger sin retener la final', () => {
    expect(css).toContain('animation: image-entrance-in 420ms var(--ease-out) backwards;');
    expect(css).toContain('animation-delay: calc(var(--image-entrance-index, 0) * 90ms);');
  });

  it('impulsa el stagger: JS escribe exactamente la variable que el retardo CSS consume', () => {
    // Regresión del desalineo JS↔CSS: la variable se extrae del archivo real de
    // estilos, no se duplica a mano, así el test rompe si cualquiera de los
    // dos lados cambia de nombre o de mecanismo.
    const delayContract = /animation-delay:\s*calc\(var\((--[\w-]+),\s*0\)\s\*\s*90ms\);/.exec(css);
    expect(delayContract).not.toBeNull();
    const staggerVar = delayContract?.[1] as string;

    installMatchMedia({});
    document.body.innerHTML = Array.from(
      { length: STAGGER_CAP + 2 },
      (_, i) => `<img id="img-${i}" src="/x-${i}.png" alt="Imagen ${i}">`
    ).join('');
    initImageEntrance();

    const byId = (id: string): HTMLElement => document.getElementById(id) as HTMLElement;
    // Cada imagen de contenido lleva, inline, el índice que el CSS multiplica.
    expect(byId('img-0').style.getPropertyValue(staggerVar)).toBe('0');
    expect(byId('img-4').style.getPropertyValue(staggerVar)).toBe('4');
    // Tope del stagger: la variable no crece sin límite con muchas imágenes.
    expect(byId(`img-${STAGGER_CAP}`).style.getPropertyValue(staggerVar)).toBe('8');
    expect(byId(`img-${STAGGER_CAP + 1}`).style.getPropertyValue(staggerVar)).toBe('8');
  });

  it('desactiva la animación con movimiento reducido', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('.image-entrance--run { animation: none; }');
  });
});
