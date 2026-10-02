// Feature: cursor personalizado de acento primario
// @vitest-environment jsdom
//
// Scenario: activación
// Given un entorno con hover fino y sin movimiento reducido
// When se invoca initCustomCursor()
// Then se crea un punto aria-hidden con su dot, oculto hasta el primer movimiento,
// y documentElement recibe la clase que habilita el cursor personalizado
//
// Scenario: entornos que no lo soportan
// Given puntero grueso o táctil, o movimiento reducido, o un entorno sin matchMedia
// When se invoca initCustomCursor()
// Then no se crea nada, el cursor nativo queda intacto y no falla
//
// Scenario: seguimiento y visibilidad
// Given el punto creado
// When el puntero se mueve, sale de la ventana y vuelve
// Then la posición se pinta en el frame siguiente con la última posición vista (coalescida)
// And salir de la ventana (relatedTarget nulo) oculta el punto y moverse lo devuelve
//
// Scenario: semántica de hover
// Given contenido interactivo/operable y contenido neutro
// When pointerover alcanza cada uno (también hijos de interactivos)
// Then el punto alterna el estado hover sólo sobre lo operable
//
// Harness: matchMedia controlado (jsdom no lo implementa), requestAnimationFrame
// capturado para coalescer a mano, relatedTarget definido sobre el evento y
// oyentes de window/document anotados para retirarlos tras cada test. El
// contrato CSS (pointer-events, alcance de cursor: none, acento, estados y
// transiciones) se lee del archivo real de estilos.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { initCustomCursor } from './init';

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const ENABLED_CLASS = 'has-custom-cursor';
const BOUND_FLAG = 'customCursorBound';

type RecordedListener = [string, EventListenerOrEventListenerObject];

const originalMatchMedia = window.matchMedia;

let frames: FrameRequestCallback[] = [];
let windowListeners: RecordedListener[] = [];
let documentListeners: RecordedListener[] = [];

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

interface PointerInit {
  clientX?: number;
  clientY?: number;
  relatedTarget?: EventTarget | null;
}

/** jsdom no construye relatedTarget desde MouseEventInit: se define a mano. */
function pointerEvent(type: string, init: PointerInit = {}): MouseEvent {
  const event = new MouseEvent(type, {
    bubbles: true,
    clientX: init.clientX ?? 0,
    clientY: init.clientY ?? 0
  });
  Object.defineProperty(event, 'relatedTarget', {
    value: init.relatedTarget ?? null,
    configurable: true
  });
  return event;
}

function flushFrames(): void {
  const pending = frames;
  frames = [];
  pending.forEach((frame) => frame(0));
}

function currentCursor(): HTMLElement | null {
  return document.querySelector<HTMLElement>('.custom-cursor');
}

/** Contenido neutro, interactivo real, hijo de interactivo y tabindex reales. */
function mountContent(): void {
  document.body.innerHTML = `
    <p id="plain">Texto</p>
    <a id="link" href="#x"><span id="link-child">Enlace</span></a>
    <button id="button" type="button">Botón</button>
    <div id="ghost" tabindex="-1">Fantasma</div>
    <div id="tabstop" tabindex="0">Tabstop</div>
  `;
}

beforeEach(() => {
  frames = [];
  windowListeners = [];
  documentListeners = [];
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback);
    return 0;
  });
  installMatchMedia({ [FINE_POINTER_QUERY]: true });

  const windowAdd = window.addEventListener.bind(window);
  vi.spyOn(window, 'addEventListener').mockImplementation((type, handler) => {
    windowListeners.push([type, handler as EventListenerOrEventListenerObject]);
    windowAdd(type, handler as EventListenerOrEventListenerObject);
  });
  const documentAdd = document.addEventListener.bind(document);
  vi.spyOn(document, 'addEventListener').mockImplementation((type, handler) => {
    documentListeners.push([type, handler as EventListenerOrEventListenerObject]);
    documentAdd(type, handler as EventListenerOrEventListenerObject);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  windowListeners.forEach(([type, handler]) => window.removeEventListener(type, handler));
  documentListeners.forEach(([type, handler]) => document.removeEventListener(type, handler));
  window.matchMedia = originalMatchMedia;
  delete document.documentElement.dataset[BOUND_FLAG];
  document.documentElement.classList.remove(ENABLED_CLASS);
  document.body.innerHTML = '';
});

describe('El cursor personalizado', () => {
  it('crea el punto de acento, oculto hasta el primer movimiento, y habilita la clase', () => {
    mountContent();
    initCustomCursor();

    const cursor = currentCursor();
    expect(cursor).not.toBeNull();
    expect(cursor?.getAttribute('aria-hidden')).toBe('true');
    expect(cursor?.querySelector('.custom-cursor__dot')).not.toBeNull();
    expect(cursor?.classList.contains('is-hidden')).toBe(true);
    expect(document.documentElement.classList.contains(ENABLED_CLASS)).toBe(true);
  });

  it('conserva el cursor nativo en táctil o puntero grueso', () => {
    installMatchMedia({});
    mountContent();
    initCustomCursor();

    expect(currentCursor()).toBeNull();
    expect(document.documentElement.classList.contains(ENABLED_CLASS)).toBe(false);
    expect(document.documentElement.dataset[BOUND_FLAG]).toBeUndefined();
  });

  it('conserva el cursor nativo con movimiento reducido', () => {
    installMatchMedia({ [FINE_POINTER_QUERY]: true, [REDUCED_MOTION_QUERY]: true });
    mountContent();
    initCustomCursor();

    expect(currentCursor()).toBeNull();
    expect(document.documentElement.classList.contains(ENABLED_CLASS)).toBe(false);
  });

  it('conserva el cursor nativo sin matchMedia y no falla', () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;
    mountContent();

    expect(() => initCustomCursor()).not.toThrow();

    expect(currentCursor()).toBeNull();
    expect(document.documentElement.classList.contains(ENABLED_CLASS)).toBe(false);
  });

  it('sigue al puntero en el frame siguiente con la última posición vista', () => {
    initCustomCursor();
    const cursor = currentCursor() as HTMLElement;

    window.dispatchEvent(pointerEvent('pointermove', { clientX: 120, clientY: 60 }));
    window.dispatchEvent(pointerEvent('pointermove', { clientX: 30, clientY: 40 }));

    // Coalescido: un solo frame agendado y aún sin pintar.
    expect(frames).toHaveLength(1);
    expect(cursor.style.transform).toBe('');

    flushFrames();

    expect(cursor.style.transform).toBe('translate3d(30px, 40px, 0)');
    expect(cursor.classList.contains('is-hidden')).toBe(false);
  });

  it('se oculta al salir de la ventana y vuelve con el movimiento', () => {
    initCustomCursor();
    const cursor = currentCursor() as HTMLElement;

    window.dispatchEvent(pointerEvent('pointermove', { clientX: 5, clientY: 5 }));
    flushFrames();
    expect(cursor.classList.contains('is-hidden')).toBe(false);

    // Salir de la ventana: relatedTarget nulo.
    document.body.dispatchEvent(pointerEvent('pointerout', { relatedTarget: null }));
    expect(cursor.classList.contains('is-hidden')).toBe(true);

    // Un pointerout hacia otro elemento de la página no oculta por sí solo…
    cursor.classList.remove('is-hidden');
    document.body.dispatchEvent(pointerEvent('pointerout', { relatedTarget: document.body }));
    expect(cursor.classList.contains('is-hidden')).toBe(false);

    // …y el movimiento siempre lo devuelve.
    window.dispatchEvent(pointerEvent('pointermove', { clientX: 1, clientY: 1 }));
    flushFrames();
    expect(cursor.classList.contains('is-hidden')).toBe(false);
  });

  it('alterna el estado hover exactamente sobre el contenido operable', () => {
    mountContent();
    initCustomCursor();
    const cursor = currentCursor() as HTMLElement;

    const over = (id: string): void => {
      document.getElementById(id)?.dispatchEvent(pointerEvent('pointerover'));
    };
    const hovering = (): boolean => cursor.classList.contains('is-hovering');

    over('link');
    expect(hovering()).toBe(true);

    // Los hijos de un interactivo también cuentan: closest resuelve el ancestro.
    over('link-child');
    expect(hovering()).toBe(true);

    over('plain');
    expect(hovering()).toBe(false);

    over('button');
    expect(hovering()).toBe(true);

    // tabindex="-1" no es operable por teclado: no cuenta como hoverable.
    over('ghost');
    expect(hovering()).toBe(false);

    over('tabstop');
    expect(hovering()).toBe(true);
  });

  it('no duplica el punto al reinicializar', () => {
    mountContent();
    initCustomCursor();
    initCustomCursor();

    expect(document.querySelectorAll('.custom-cursor')).toHaveLength(1);
    expect(document.documentElement.classList.contains(ENABLED_CLASS)).toBe(true);
  });
});

describe('El contrato CSS del cursor', () => {
  // Bajo jsdom, `import.meta.url` no vale como base de URL: se normaliza a
  // string antes, así que se resuelve con fileURLToPath como el resto de la suite.
  const FEATURE_DIR = dirname(fileURLToPath(`${import.meta.url}`));
  const css = readFileSync(join(FEATURE_DIR, '../../styles/portfolio/custom-cursor.css'), 'utf8');
  /** Sólo reglas: los comentarios de diseño no cuentan como contrato. */
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, '');

  it('nunca bloquea el puntero ni participa del layout', () => {
    expect(css).toContain('pointer-events: none');
    expect(css).toContain('position: fixed');
  });

  it('ancla el punto en el origen del viewport: translate3d(clientX, clientY) coincide con el puntero', () => {
    // Regresión: `position: fixed` sin top/left parte del origen en flujo
    // estático y desplaza el punto. Anclado en 0/0, las coordenadas de cliente
    // que pinta init.ts son exactamente la posición del viewport.
    expect(rules).toMatch(/\.custom-cursor\s*\{[^}]*position:\s*fixed;[^}]*top:\s*0;[^}]*left:\s*0;/);
  });

  it('esconde el cursor nativo sólo bajo la clase de habilitación', () => {
    expect(rules).toContain('.has-custom-cursor,\n.has-custom-cursor * { cursor: none; }');
    expect(rules.match(/cursor: none/g)).toHaveLength(1);
  });

  it('usa el contraste del tema y amplía el punto sin perder opacidad al hover', () => {
    expect(css).toContain('background: var(--accent)');
    expect(css).toContain('background: rgb(var(--app-accent-contrast))');
    expect(css).toContain('opacity: 1');
    expect(css).toContain('transform: scale(1.6)');
  });

  it('transiciona sólo opacidad y transformación', () => {
    expect(css).toContain('opacity 160ms var(--ease-out)');
    expect(css).toContain('opacity 180ms var(--ease-out)');
    expect(css).toContain('transform 180ms var(--ease-out)');
    expect(css).not.toMatch(/transition[^;]*(width|height|margin|top|left)/);
  });

  it('degrada con movimiento reducido', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toMatch(/\.custom-cursor,\s*\n\s*\.custom-cursor__dot \{ transition: none; \}/);
  });
});
