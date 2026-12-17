// Feature: Hover letra→tile del nombre del Hero («Héctor Reyes»)
// @vitest-environment jsdom
//
// Scenario: Importar e inicializar el hover del nombre durante un render de servidor
// Given un entorno sin `document` (o sin `matchMedia`)
// When se importa el módulo, se invoca initHeroNameHover() y se ejecuta su limpieza
// Then ninguna de las operaciones falla ni toca el DOM
//
// Scenario: el controller por raíz sortea, demora y limpia de forma determinista
// Given el h1 del Hero con sus once letras y un espacio textual real
// And matchMedia controlado (jsdom no lo implementa) y reloj falso para el delay de 180 ms
// When el puntero mouse entra y sale de las letras bajo hover fino y sin movimiento reducido
// Then cada activación sortea una de tres variantes sin reemplazar el texto de la letra
// And la restauración ocurre justo a los 180 ms y una reentrada la cancela sin texto intermedio
// And reduce o la pérdida de hover fino retiran tiles y timers de inmediato, sin autoactivar al volver
// And el cleanup repetido deja el DOM como al inicio y el reinit no duplica listeners ni tiles
//
// Harness: el SSR-safety se simula anulando los globales `document`/`window` con
// `vi.stubGlobal` (el docblock de entorno es por archivo); el resto usa jsdom real.
// El sorteo se fuerza con `Math.random` espiado en 0 y casi 1: cada activación consulta
// una vez el azar, sin falsear la independencia entre activaciones. Los diez hovers del
// spec son comprobación observacional de navegador (Unidad D); aquí se fuerzan ambos
// resultados. jsdom no pinta transiciones: el fade de 150 ms es contrato CSS de la Unidad C.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initHeroNameHover } from '@lib/core/hero-name-hover';

const FINE_HOVER_QUERY = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/* ------------------------------------------------------------------ */
/* matchMedia controlable: jsdom no lo implementa                     */
/* ------------------------------------------------------------------ */

type MediaQueryStub = {
  matches: boolean;
  media: string;
  addEventListener(type: string, listener: (event: { matches: boolean }) => void): void;
  removeEventListener(type: string, listener: (event: { matches: boolean }) => void): void;
};

type MatchMediaControl = {
  change(media: string, matches: boolean): void;
  /** Suscriptores vivos de una consulta: delata suscripciones duplicadas. */
  listenerCount(media: string): number;
};

function installMatchMedia(initial: Record<string, boolean> = {}): MatchMediaControl {
  const registered = new Map<
    string,
    { query: MediaQueryStub; listeners: Set<(event: { matches: boolean }) => void> }
  >();
  const query = (media: string): MediaQueryStub => {
    let entry = registered.get(media);
    if (!entry) {
      const listeners = new Set<(event: { matches: boolean }) => void>();
      entry = {
        listeners,
        query: {
          matches: initial[media] ?? false,
          media,
          addEventListener(type, listener) {
            if (type === 'change') listeners.add(listener);
          },
          removeEventListener(type, listener) {
            if (type === 'change') listeners.delete(listener);
          }
        }
      };
      registered.set(media, entry);
    }
    return entry.query;
  };

  window.matchMedia = ((media: string) => query(media)) as unknown as typeof window.matchMedia;

  return {
    change(media, matches) {
      const entry = registered.get(media);
      if (!entry) return;
      entry.query.matches = matches;
      entry.listeners.forEach((listener) => listener({ matches }));
    },
    listenerCount(media) {
      return registered.get(media)?.listeners.size ?? 0;
    }
  };
}

/* ------------------------------------------------------------------ */
/* Fixture del h1 del Hero (contrato de marcado de la Unidad A)        */
/* ------------------------------------------------------------------ */

// Once letras con slot estable de dos dígitos: la clave no es el glifo, así las
// dos «e» se distinguen. Espejo de la lista de Hero.astro, verificada aparte
// por navigation-semantics.test.ts sobre el componente renderizado real.
const NAME_LETTERS = [
  { slot: '00', glyph: 'H' },
  { slot: '01', glyph: 'é' },
  { slot: '02', glyph: 'c' },
  { slot: '03', glyph: 't' },
  { slot: '04', glyph: 'o' },
  { slot: '05', glyph: 'r' },
  { slot: '06', glyph: 'R' },
  { slot: '07', glyph: 'e' },
  { slot: '08', glyph: 'y' },
  { slot: '09', glyph: 'e' },
  { slot: '10', glyph: 's' }
] as const;

// Nombre accesible explícito del h1, derivado de la misma lista: espejo del contrato de
// Hero.astro (verificado sobre el componente real por navigation-semantics.test.ts).
const HERO_NAME = [
  NAME_LETTERS.slice(0, 6).map(({ glyph }) => glyph).join(''),
  NAME_LETTERS.slice(6).map(({ glyph }) => glyph).join('')
].join(' ');

/** Monta el h1 del Hero; `letterCount` menor que 11 produce una raíz incompleta. */
function mountName(letterCount: number = NAME_LETTERS.length): HTMLHeadingElement {
  const root = document.createElement('h1');
  root.className = 'hero__name';
  root.setAttribute('data-hero-name', '');
  root.setAttribute('aria-label', HERO_NAME);
  const letters = NAME_LETTERS.slice(0, letterCount).map(({ slot, glyph }) => {
    const letter = document.createElement('span');
    letter.className = 'hero__name-letter';
    letter.setAttribute('data-hero-name-letter', '');
    letter.setAttribute('data-slot', slot);
    letter.textContent = glyph;
    root.appendChild(letter);
    return letter;
  });
  // El espacio real entre «Héctor» y «Reyes» vive como nodo de texto del h1.
  if (letterCount === NAME_LETTERS.length) {
    root.insertBefore(document.createTextNode(' '), letters[6]);
  }
  document.body.appendChild(root);
  return root;
}

function lettersOf(root: HTMLElement): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>('[data-hero-name-letter]'));
}

function tilesOf(letter: HTMLElement): HTMLElement[] {
  return Array.from(letter.querySelectorAll<HTMLElement>('.hero__name-tile'));
}

/** Entrada/salida de puntero: `pointerenter` no burbujea, se despacha en la letra. */
function pointerEvent(type: 'pointerenter' | 'pointerleave', pointerType: string): PointerEvent {
  return new PointerEvent(type, { bubbles: false, pointerType });
}

function hoverLetter(letter: HTMLElement, pointerType = 'mouse'): void {
  letter.dispatchEvent(pointerEvent('pointerenter', pointerType));
}

/** Toque o lápiz: en táctil no hay hover; un tap real también suelta el puntero. */
function tapLetter(letter: HTMLElement, pointerType = 'touch'): void {
  const pointerId = 1;
  letter.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      pointerType,
      pointerId,
      clientX: 1,
      clientY: 1
    })
  );
  if (pointerType !== 'mouse') {
    document.dispatchEvent(
      new PointerEvent('pointerup', {
        bubbles: true,
        pointerType,
        pointerId,
        clientX: 1,
        clientY: 1
      })
    );
  }
}

/** Arrastre táctil: requiere `elementFromPoint` mockeado vía `stubLetterUnderPointer`. */
const TOUCH_POINTER_ID = 7;

/** `gap` = centro del espacio real del h1; `null` = fuera del título. */
function stubTouchHit(root: HTMLElement, hit: HTMLElement | 'gap' | null): void {
  document.elementFromPoint = vi.fn(() => {
    if (hit === 'gap') return root;
    return hit;
  }) as typeof document.elementFromPoint;
}

function enablePointerCapture(root: HTMLElement): void {
  root.setPointerCapture = vi.fn();
  root.releasePointerCapture = vi.fn();
}

function touchDown(letter: HTMLElement, clientX = 10, clientY = 10): void {
  letter.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      pointerType: 'touch',
      pointerId: TOUCH_POINTER_ID,
      clientX,
      clientY
    })
  );
}

/** pointerdown en el espacio interno del h1 (sin letra bajo el dedo). */
function touchDownGap(
  root: HTMLElement,
  pointerType: 'touch' | 'pen' = 'touch',
  clientX = 95,
  clientY = 10
): void {
  root.dispatchEvent(
    new PointerEvent('pointerdown', {
      bubbles: true,
      pointerType,
      pointerId: TOUCH_POINTER_ID,
      clientX,
      clientY
    })
  );
}

function touchMove(
  root: HTMLElement,
  hit: HTMLElement | 'gap' | null,
  clientX = 30,
  clientY = 10
): void {
  stubTouchHit(root, hit);
  document.dispatchEvent(
    new PointerEvent('pointermove', {
      bubbles: true,
      pointerType: 'touch',
      pointerId: TOUCH_POINTER_ID,
      clientX,
      clientY
    })
  );
}

function touchEnd(
  _root: HTMLElement,
  type: 'pointerup' | 'pointercancel' = 'pointerup',
  clientX = 30,
  clientY = 10
): void {
  document.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      pointerType: 'touch',
      pointerId: TOUCH_POINTER_ID,
      clientX,
      clientY
    })
  );
}

/** Chrome: tras `setPointerCapture` en el h1, la letra recibe `pointerleave` táctil. */
function touchLeaveLetter(letter: HTMLElement): void {
  letter.dispatchEvent(
    new PointerEvent('pointerleave', {
      bubbles: false,
      pointerType: 'touch',
      pointerId: TOUCH_POINTER_ID
    })
  );
}

/** Espera la visibilidad mínima de cruce (100 ms) y dispara salidas diferidas. */
function flushSwipeExits(): void {
  vi.advanceTimersByTime(100);
  vi.runOnlyPendingTimers();
}

/** Acumula la unión histórica de letras que llegaron a `data-active` durante el gesto. */
function createActiveLetterLedger(letters: HTMLElement[]): {
  seen: Set<HTMLElement>;
  record(): void;
} {
  const seen = new Set<HTMLElement>();
  return {
    seen,
    record() {
      for (const letter of letters) {
        if (letter.hasAttribute('data-active')) seen.add(letter);
      }
    }
  };
}

function leaveLetter(letter: HTMLElement, pointerType = 'mouse'): void {
  letter.dispatchEvent(pointerEvent('pointerleave', pointerType));
}

/* ------------------------------------------------------------------ */
/* Harness común                                                       */
/* ------------------------------------------------------------------ */

let media: MatchMediaControl;
let cleanups: (() => void)[] = [];
const originalMatchMedia = window.matchMedia;

/** Init que registra su cleanup para el afterEach: ningún controller escapa del test. */
function initName(): () => void {
  const cleanup = initHeroNameHover();
  cleanups.push(cleanup);
  return cleanup;
}

beforeEach(() => {
  vi.useFakeTimers();
  media = installMatchMedia({ [FINE_HOVER_QUERY]: true, [REDUCED_MOTION_QUERY]: false });
});

afterEach(() => {
  for (const cleanup of cleanups) cleanup();
  cleanups = [];
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.matchMedia = originalMatchMedia;
  document.body.innerHTML = '';
});

describe('Hover del nombre del Hero sin DOM', () => {
  it('se inicializa como no-op en lugar de fallar', () => {
    // El docblock de entorno es por archivo: el SSR se simula anulando los globales.
    vi.stubGlobal('document', undefined);
    vi.stubGlobal('window', undefined);

    const cleanup = initHeroNameHover();

    expect(cleanup).toBeTypeOf('function');
    expect(() => cleanup()).not.toThrow();
    // La limpieza es idempotente: repetirla tampoco lanza ni toca el DOM.
    expect(() => cleanup()).not.toThrow();
  });

  it('sin matchMedia también retorna un cleanup inocuo', () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;

    const cleanup = initHeroNameHover();

    expect(cleanup).toBeTypeOf('function');
    expect(() => cleanup()).not.toThrow();
    expect(() => cleanup()).not.toThrow();
  });
});

describe('Inicialización por raíz', () => {
  it('una raíz incompleta queda como no-op, sin listeners parciales', () => {
    const root = mountName(5);
    const letters = lettersOf(root);
    const spies = letters.map((letter) => vi.spyOn(letter, 'addEventListener'));

    const cleanup = initName();

    expect(cleanup).toBeTypeOf('function');
    for (const spy of spies) expect(spy).not.toHaveBeenCalled();
    hoverLetter(letters[0]);
    expect(letters[0].hasAttribute('data-active')).toBe(false);
    expect(tilesOf(letters[0])).toHaveLength(0);
  });

  it('inicializar dos veces no duplica listeners y devuelve el mismo cleanup', () => {
    const root = mountName();
    const letters = lettersOf(root);
    const spies = letters.map((letter) => vi.spyOn(letter, 'addEventListener'));

    const first = initName();
    const second = initName();

    expect(second).toBe(first);
    for (const spy of spies) {
      expect(spy.mock.calls.filter(([type]) => type === 'pointerenter')).toHaveLength(1);
      expect(spy.mock.calls.filter(([type]) => type === 'pointerleave')).toHaveLength(1);
    }
    expect(media.listenerCount(FINE_HOVER_QUERY)).toBe(1);
    expect(media.listenerCount(REDUCED_MOTION_QUERY)).toBe(1);
  });
});

describe('Activación y sorteo de variantes', () => {
  it('cada activación sortea una de tres variantes de forma independiente', () => {
    const root = mountName();
    const letter = lettersOf(root)[4];
    initName();
    const random = vi.spyOn(Math, 'random');

    random.mockReturnValue(0); // floor(0 * 3) = 0
    hoverLetter(letter);
    expect(letter.getAttribute('data-active-variant')).toBe('0');
    expect(letter.hasAttribute('data-active')).toBe(true);

    leaveLetter(letter);
    vi.advanceTimersByTime(180);
    expect(letter.hasAttribute('data-active')).toBe(false);

    random.mockReturnValue(0.5); // floor(1.5) = 1
    hoverLetter(letter);
    expect(letter.getAttribute('data-active-variant')).toBe('1');
    expect(letter.hasAttribute('data-active')).toBe(true);

    leaveLetter(letter);
    vi.advanceTimersByTime(180);
    expect(letter.hasAttribute('data-active')).toBe(false);

    random.mockReturnValue(0.999999); // floor(2.999997) = 2
    hoverLetter(letter);
    expect(letter.getAttribute('data-active-variant')).toBe('2');
    expect(letter.hasAttribute('data-active')).toBe(true);

    // Una consulta al azar por activación: sin alternancia obligatoria ni sorteo global.
    expect(random).toHaveBeenCalledTimes(3);
  });

  it('tras la primera activación cada slot tiene tres tiles vacíos y el texto del h1 queda intacto', () => {
    const root = mountName();
    const letters = lettersOf(root);
    initName();
    vi.spyOn(Math, 'random').mockReturnValue(0.5);

    for (const letter of letters) {
      hoverLetter(letter);
      const tiles = tilesOf(letter);
      expect(tiles).toHaveLength(3);
      expect(tiles.map((tile) => tile.getAttribute('data-variant'))).toEqual(['0', '1', '2']);
      for (const tile of tiles) {
        expect(tile.className).toBe('hero__name-tile');
        expect(tile.getAttribute('aria-hidden')).toBe('true');
        expect(tile.textContent).toBe('');
      }
    }

    // Los tiles son vacíos y decorativos: el nombre accesible/copiable no cambia. El
    // contrato de nombre accesible es explícito: el h1 lleva `aria-label` —observado en
    // navegador real, los spans inline-block nombran el h1 letra a letra («H é c t o r
    // R e y e s») aunque `textContent` sea exacto—. El `aria-label` coincide byte a byte
    // con el texto visible (Label in Name, WCAG 2.5.3) y sin `aria-labelledby` ni texto
    // oculto adicional el nombre no se duplica. Las letras no son paradas de teclado.
    expect(root.textContent).toBe('Héctor Reyes');
    expect(root.getAttribute('aria-label')).toBe('Héctor Reyes');
    expect(root.getAttribute('aria-labelledby')).toBe(null);
    for (const letter of letters) {
      expect(letter.getAttribute('tabindex')).toBe(null);
      expect(letter.getAttribute('role')).toBe(null);
    }
    // La paridad exacta del `aria-label` servido por el componente real la verifica
    // navigation-semantics.test.ts sobre la página renderizada; jsdom no expone árbol
    // de accesibilidad, así que el anuncio real queda para la Unidad D.
  });
});

describe('Restauración demorada de 180 ms', () => {
  it('la letra se restaura justo al cumplir 180 ms, no antes', () => {
    const root = mountName();
    const letter = lettersOf(root)[0];
    initName();
    vi.spyOn(Math, 'random').mockReturnValue(0);

    hoverLetter(letter);
    leaveLetter(letter);

    vi.advanceTimersByTime(179);
    expect(letter.hasAttribute('data-active')).toBe(true); // visible durante el delay
    vi.advanceTimersByTime(1);
    expect(letter.hasAttribute('data-active')).toBe(false); // restaurado a los 180 ms
  });

  it('reentrar antes de 180 ms cancela la restauración sin mostrar el texto', () => {
    const root = mountName();
    const letter = lettersOf(root)[0];
    initName();
    vi.spyOn(Math, 'random').mockReturnValue(0);

    hoverLetter(letter);
    leaveLetter(letter);
    vi.advanceTimersByTime(120);
    hoverLetter(letter); // reentrada dentro del delay

    // El temporizador pendiente quedó cancelado: pase lo que pase, no expira.
    vi.advanceTimersByTime(600);
    expect(letter.hasAttribute('data-active')).toBe(true);

    // Una salida posterior programa un delay completo desde cero.
    leaveLetter(letter);
    vi.advanceTimersByTime(179);
    expect(letter.hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(1);
    expect(letter.hasAttribute('data-active')).toBe(false);
  });

  it('letras distintas mantienen temporizadores independientes', () => {
    const letters = lettersOf(mountName());
    initName();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const first = letters[0];
    const second = letters[5];

    hoverLetter(first);
    leaveLetter(first); // restauraría en t=180
    vi.advanceTimersByTime(100);
    hoverLetter(second);
    leaveLetter(second); // restauraría en t=280

    vi.advanceTimersByTime(80); // t=180
    expect(first.hasAttribute('data-active')).toBe(false);
    expect(second.hasAttribute('data-active')).toBe(true);

    vi.advanceTimersByTime(99); // t=279
    expect(second.hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(1); // t=280
    expect(second.hasAttribute('data-active')).toBe(false);
  });
});

describe('Gates de entorno: hover fino, movimiento reducido e híbridos', () => {
  it('con reduce activo al cargar ninguna letra muestra tiles', () => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: true, [REDUCED_MOTION_QUERY]: true });
    const letter = lettersOf(mountName())[0];

    initName();
    hoverLetter(letter);

    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(tilesOf(letter)).toHaveLength(0);
  });

  it('sin hover fino al cargar el hover del mouse no activa nada, pero la entrada sí corre', () => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: false, [REDUCED_MOTION_QUERY]: false });
    const letter = lettersOf(mountName())[0];

    initName();
    vi.advanceTimersByTime(1200);
    expect(letter.hasAttribute('data-active')).toBe(false);

    hoverLetter(letter);
    expect(letter.hasAttribute('data-active')).toBe(false);
  });

  it('un cambio dinámico a reduce retira el tile de inmediato y la recuperación no autoactiva', () => {
    const letter = lettersOf(mountName())[0];
    initName();
    vi.spyOn(Math, 'random').mockReturnValue(0);

    hoverLetter(letter);
    expect(letter.hasAttribute('data-active')).toBe(true);
    leaveLetter(letter); // restauración pendiente en t=180
    vi.advanceTimersByTime(50);

    media.change(REDUCED_MOTION_QUERY, true);
    // Retiro inmediato: sin avanzar los relojes, el delay de 180 ms no aplica.
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(letter.hasAttribute('data-active-variant')).toBe(false);
    expect(tilesOf(letter)).toHaveLength(0);
    vi.advanceTimersByTime(1000);
    expect(letter.hasAttribute('data-active')).toBe(false);

    // Volver a no-preference no reanuda el efecto: exige una nueva activación.
    media.change(REDUCED_MOTION_QUERY, false);
    vi.advanceTimersByTime(1000);
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(tilesOf(letter)).toHaveLength(0);

    hoverLetter(letter);
    expect(letter.hasAttribute('data-active')).toBe(true);
    expect(tilesOf(letter)).toHaveLength(3);
  });

  it('perder el hover fino retira también los tiles activos y no autoactiva al volver', () => {
    const letter = lettersOf(mountName())[0];
    initName();
    vi.spyOn(Math, 'random').mockReturnValue(0);

    hoverLetter(letter);
    expect(letter.hasAttribute('data-active')).toBe(true);

    media.change(FINE_HOVER_QUERY, false);
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(tilesOf(letter)).toHaveLength(0);

    media.change(FINE_HOVER_QUERY, true);
    vi.advanceTimersByTime(1000);
    expect(letter.hasAttribute('data-active')).toBe(false);
  });

  it('eventos touch y pen de un híbrido no activan el efecto; el mouse sí', () => {
    const letter = lettersOf(mountName())[0];
    initName();
    // Deja asentar la entrada automática de carga antes de probar los gates de puntero.
    vi.advanceTimersByTime(1200);

    hoverLetter(letter, 'touch');
    expect(letter.hasAttribute('data-active')).toBe(false);
    hoverLetter(letter, 'pen');
    expect(letter.hasAttribute('data-active')).toBe(false);
    // Los tiles ya existen desde la entrada de carga; touch/pen no los retira ni los activa.
    expect(tilesOf(letter)).toHaveLength(3);

    hoverLetter(letter, 'mouse');
    expect(letter.hasAttribute('data-active')).toBe(true);
    expect(tilesOf(letter)).toHaveLength(3);
  });
});

describe('Cleanup y reinit', () => {
  it('el cleanup retira listeners, tiles y atributos, y es idempotente', () => {
    const root = mountName();
    const letters = lettersOf(root);
    const removeSpies = letters.map((letter) => vi.spyOn(letter, 'removeEventListener'));

    const cleanup = initName();
    const letter = letters[7];
    vi.spyOn(Math, 'random').mockReturnValue(0);
    hoverLetter(letter);
    leaveLetter(letter); // temporizador pendiente

    cleanup();
    cleanup(); // idempotente

    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(letter.hasAttribute('data-active-variant')).toBe(false);
    expect(tilesOf(letter)).toHaveLength(0);
    for (const spy of removeSpies) {
      expect(spy.mock.calls.filter(([type]) => type === 'pointerenter')).toHaveLength(1);
      expect(spy.mock.calls.filter(([type]) => type === 'pointerleave')).toHaveLength(1);
    }
    expect(media.listenerCount(FINE_HOVER_QUERY)).toBe(0);
    expect(media.listenerCount(REDUCED_MOTION_QUERY)).toBe(0);
    // El temporizador de restauración pendiente quedó cancelado con el cleanup.
    vi.advanceTimersByTime(1000);
    expect(letter.hasAttribute('data-active')).toBe(false);
  });

  it('reinit tras el cleanup no duplica listeners ni tiles', () => {
    const root = mountName();
    const letters = lettersOf(root);
    const letter = letters[2];

    const first = initName();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    hoverLetter(letter);
    expect(tilesOf(letter)).toHaveLength(3);
    first();

    const second = initName();
    random.mockClear(); // descarta la consulta de la activación previa al cleanup
    hoverLetter(letter);
    // Un solo listener vivo por letra: una sola consulta al azar por activación.
    expect(random).toHaveBeenCalledTimes(1);
    expect(tilesOf(letter)).toHaveLength(3);
    expect(letter.hasAttribute('data-active')).toBe(true);

    // El ciclo completo sigue funcional tras el reinit.
    leaveLetter(letter);
    vi.advanceTimersByTime(180);
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(second).toBe(first); // el cleanup compartido sigue siendo el mismo
  });
});

describe('Entrada automática en la primera vista y en el retorno de foco de la ventana', () => {
  it('la carga inicial muestra las once letras con tile y las cede al texto tras sostenerlas', () => {
    const root = mountName();
    const letters = lettersOf(root);

    initName();

    for (const letter of letters) {
      expect(letter.hasAttribute('data-active')).toBe(true);
      expect(tilesOf(letter)).toHaveLength(3);
    }

    // Ninguna letra suelta antes del mínimo posible de sostenido (base sin margen aleatorio).
    vi.advanceTimersByTime(649);
    expect(letters[0].hasAttribute('data-active')).toBe(true);
    // Pasado el máximo posible (base + margen aleatorio), todas cedieron el paso al texto.
    vi.advanceTimersByTime(551);
    for (const letter of letters) {
      expect(letter.hasAttribute('data-active')).toBe(false);
    }
    // Nombre accesible/copiable intacto durante y después de la entrada.
    expect(root.textContent).toBe('Héctor Reyes');
  });

  it('cada letra se desvanece en un instante propio: el margen aleatorio escalona la salida', () => {
    const letters = lettersOf(mountName());
    const random = vi.spyOn(Math, 'random');
    random
      .mockReturnValueOnce(0) // letra 0: variante
      .mockReturnValueOnce(0) // letra 0: margen aleatorio 0 → sostenida 650 ms
      .mockReturnValueOnce(0) // letra 1: variante
      .mockReturnValueOnce(1) // letra 1: margen aleatorio máximo → sostenida 1150 ms
      .mockReturnValue(0); // resto de letras: 650 ms, no participan de esta aserción

    initName();

    vi.advanceTimersByTime(650);
    expect(letters[0].hasAttribute('data-active')).toBe(false); // ya empezó a desvanecerse
    expect(letters[1].hasAttribute('data-active')).toBe(true); // sigue sostenida 500 ms más

    vi.advanceTimersByTime(500);
    expect(letters[1].hasAttribute('data-active')).toBe(false);
  });

  it('la salida usa una curva de transición propia y más larga, que el JS retira al terminar', () => {
    const letter = lettersOf(mountName())[0];
    vi.spyOn(Math, 'random').mockReturnValue(0); // sostenida 650 ms exactos
    initName();

    vi.advanceTimersByTime(650);
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(letter.hasAttribute('data-entrance-exit')).toBe(true); // curva suave activa durante el fundido

    vi.advanceTimersByTime(479);
    expect(letter.hasAttribute('data-entrance-exit')).toBe(true);
    vi.advanceTimersByTime(1);
    expect(letter.hasAttribute('data-entrance-exit')).toBe(false); // transición terminada, marca retirada
  });

  it('un hover real durante la salida de la entrada cancela la curva suave y retoma la rápida', () => {
    const letter = lettersOf(mountName())[0];
    vi.spyOn(Math, 'random').mockReturnValue(0); // sostenida 650 ms
    initName();

    vi.advanceTimersByTime(650); // empieza a desvanecerse con la curva suave
    expect(letter.hasAttribute('data-entrance-exit')).toBe(true);

    hoverLetter(letter);
    expect(letter.hasAttribute('data-entrance-exit')).toBe(false);
    expect(letter.hasAttribute('data-active')).toBe(true);

    leaveLetter(letter);
    vi.advanceTimersByTime(180);
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(letter.hasAttribute('data-entrance-exit')).toBe(false); // el leave normal no la reactiva
  });

  it('recuperar el foco de la ventana repite la entrada solo si se había perdido antes', () => {
    const letter = lettersOf(mountName())[3];
    initName();
    vi.advanceTimersByTime(1200); // asienta la entrada de carga (máximo sostenido posible)

    window.dispatchEvent(new Event('focus'));
    expect(letter.hasAttribute('data-active')).toBe(false); // sin pérdida previa de foco, no repite

    window.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new Event('focus'));
    expect(letter.hasAttribute('data-active')).toBe(true);

    vi.advanceTimersByTime(1200);
    expect(letter.hasAttribute('data-active')).toBe(false);
  });

  it('en táctil (sin hover fino) la carga inicial también muestra las imágenes', () => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: false, [REDUCED_MOTION_QUERY]: false });
    const letter = lettersOf(mountName())[0];
    initName();
    expect(letter.hasAttribute('data-active')).toBe(true);
    expect(tilesOf(letter)).toHaveLength(3);
    vi.advanceTimersByTime(1200);
    expect(letter.hasAttribute('data-active')).toBe(false);
  });

  it('con movimiento reducido la carga inicial no activa ninguna letra', () => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: false, [REDUCED_MOTION_QUERY]: true });
    const letter = lettersOf(mountName())[0];
    initName();
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(tilesOf(letter)).toHaveLength(0);
  });

  it('tocar una letra en táctil muestra su imagen y la suelta tras 900 ms', () => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: false, [REDUCED_MOTION_QUERY]: false });
    const letters = lettersOf(mountName());
    initName();
    vi.advanceTimersByTime(1200); // asienta la entrada de carga
    expect(letters[2].hasAttribute('data-active')).toBe(false);

    tapLetter(letters[2]);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    expect(letters[3].hasAttribute('data-active')).toBe(false);
    vi.advanceTimersByTime(899);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(1);
    expect(letters[2].hasAttribute('data-active')).toBe(false);
    expect(letters[2].hasAttribute('data-entrance-exit')).toBe(true);
  });

  it('pointerleave táctil tras captura no acorta el tap a 180 ms', () => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: false, [REDUCED_MOTION_QUERY]: false });
    const root = mountName();
    enablePointerCapture(root);
    const letter = lettersOf(root)[2];
    initName();
    vi.advanceTimersByTime(1200);

    touchDown(letter, 10, 10);
    touchLeaveLetter(letter);
    vi.advanceTimersByTime(250);
    expect(letter.hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(550);
    expect(letter.hasAttribute('data-active')).toBe(true);
    touchEnd(root, 'pointerup', 10, 10);
    vi.advanceTimersByTime(800);
    expect(letter.hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(100);
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(letter.hasAttribute('data-entrance-exit')).toBe(true);
  });

  it('un segundo toque reinicia el tiempo de la imagen y el mouse no usa pointerdown', () => {
    const letters = lettersOf(mountName());
    initName();
    vi.advanceTimersByTime(1200);

    tapLetter(letters[2]);
    vi.advanceTimersByTime(600);
    tapLetter(letters[2]);
    vi.advanceTimersByTime(600);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(300);
    expect(letters[2].hasAttribute('data-active')).toBe(false);

    tapLetter(letters[4], 'mouse');
    expect(letters[4].hasAttribute('data-active')).toBe(false);
  });

  it('con movimiento reducido tocar una letra no hace nada', () => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: false, [REDUCED_MOTION_QUERY]: true });
    const letter = lettersOf(mountName())[0];
    initName();
    tapLetter(letter);
    expect(letter.hasAttribute('data-active')).toBe(false);
    expect(tilesOf(letter)).toHaveLength(0);
  });

});

describe('Arrastre táctil entre letras', () => {
  beforeEach(() => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: false, [REDUCED_MOTION_QUERY]: false });
  });

  it('al deslizar en ambos sentidos activa cada letra recorrida sin re-sortear al permanecer', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[0]);
    touchMove(root, letters[1], 40, 10);
    expect(letters[1].hasAttribute('data-active')).toBe(true);
    touchMove(root, letters[2], 70, 10);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    expect(random).toHaveBeenCalledTimes(3);
    flushSwipeExits();
    expect(letters[0].hasAttribute('data-active')).toBe(false);

    const variantWhileHovering = letters[2].getAttribute('data-active-variant');
    touchMove(root, letters[2], 70, 10);
    expect(letters[2].getAttribute('data-active-variant')).toBe(variantWhileHovering);
    expect(random).toHaveBeenCalledTimes(3);

    touchMove(root, letters[0], 20, 10);
    flushSwipeExits();
    expect(letters[0].hasAttribute('data-active')).toBe(true);
    expect(letters[2].hasAttribute('data-active')).toBe(false);
  });

  it('cruzar el espacio entre nombre y apellido permite continuar el recorrido', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[5]);
    touchMove(root, 'gap', 95, 10);
    expect(letters[5].hasAttribute('data-active')).toBe(false);
    touchMove(root, letters[6], 110, 10);
    expect(letters[6].hasAttribute('data-active')).toBe(true);
    expect(letters[5].hasAttribute('data-active')).toBe(false);
  });

  it('al soltar un swipe inicia la salida suave de la letra bajo el dedo', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[0]);
    touchMove(root, letters[3], 50, 10);
    flushSwipeExits();
    touchEnd(root);
    expect(letters[3].hasAttribute('data-active')).toBe(false);
    expect(letters[3].hasAttribute('data-entrance-exit')).toBe(true);
  });

  it('pointercancel se comporta como pointerup y el siguiente gesto funciona', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[4]);
    touchMove(root, letters[7], 50, 10);
    flushSwipeExits();
    touchEnd(root, 'pointercancel');
    flushSwipeExits();
    expect(letters[7].hasAttribute('data-active')).toBe(false);

    tapLetter(letters[2]);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(900);
    expect(letters[2].hasAttribute('data-active')).toBe(false);
  });

  it('pointerleave táctil durante el swipe no cancela la letra actual con 180 ms', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[0]);
    vi.advanceTimersByTime(500);
    touchMove(root, letters[8], 80, 10);
    touchLeaveLetter(letters[8]);
    vi.advanceTimersByTime(500);
    expect(letters[8].hasAttribute('data-active')).toBe(true);
    touchEnd(root, 'pointerup', 80, 10);
    flushSwipeExits();
    expect(letters[8].hasAttribute('data-active')).toBe(false);
  });

  it('con movimiento reducido el arrastre táctil no activa letras', () => {
    media = installMatchMedia({ [FINE_HOVER_QUERY]: false, [REDUCED_MOTION_QUERY]: true });
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();

    touchDown(letters[0]);
    expect(root.hasAttribute('data-touch-select-guard')).toBe(true);
    touchMove(root, letters[4]);
    expect(root.hasAttribute('data-touch-select-guard')).toBe(true);
    touchEnd(root);
    expect(letters[0].hasAttribute('data-active')).toBe(false);
    expect(letters[4].hasAttribute('data-active')).toBe(false);
    expect(root.hasAttribute('data-touch-select-guard')).toBe(false);
  });

  it('un barrido rápido con muestras dispersas rellena las letras intermedias en ambos sentidos', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[0]);
    touchMove(root, letters[3], 40, 10);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    touchMove(root, letters[6], 80, 10);
    expect(letters[5].hasAttribute('data-active')).toBe(true);
    touchMove(root, letters[10], 140, 10);
    expect(letters[9].hasAttribute('data-active')).toBe(true);
    flushSwipeExits();
    expect(letters[10].hasAttribute('data-active')).toBe(true);

    touchMove(root, letters[6], 80, 10);
    expect(letters[7].hasAttribute('data-active')).toBe(true);
    touchMove(root, letters[3], 40, 10);
    expect(letters[4].hasAttribute('data-active')).toBe(true);
    touchMove(root, letters[0], 10, 10);
    flushSwipeExits();
    expect(letters[0].hasAttribute('data-active')).toBe(true);
  });

  it('salir del título y volver no traza un puente falso entre letras', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[0]);
    touchMove(root, letters[3], 50, 10);
    flushSwipeExits();
    touchMove(root, null, 200, 200);
    touchMove(root, letters[10], 140, 10);
    flushSwipeExits();

    expect(letters[3].hasAttribute('data-active')).toBe(false);
    expect(letters[10].hasAttribute('data-active')).toBe(true);
    for (const skipped of [letters[0], letters[1], letters[2], letters[4], letters[5], letters[6], letters[7], letters[8], letters[9]]) {
      expect(skipped.hasAttribute('data-active')).toBe(false);
    }
  });

  it('ida y vuelta letra a letra cruzando hueco reactiva 05 al regresar', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    const stepTo = (index: number, clientX: number): void => {
      touchMove(root, letters[index], clientX, 10);
      expect(letters[index].hasAttribute('data-active')).toBe(true);
    };

    // Un solo pointerdown: 00→01→02→03→04→05→gap→06→…→10, luego inverso cruzando gap.
    touchDown(letters[0]);
    expect(letters[0].hasAttribute('data-active')).toBe(true);
    for (const [i, idx] of [1, 2, 3, 4, 5].entries()) {
      stepTo(idx, 22 + i * 8);
    }
    touchMove(root, 'gap', 95, 10);
    expect(letters[5].hasAttribute('data-active')).toBe(false);
    for (const [i, idx] of [6, 7, 8, 9, 10].entries()) {
      stepTo(idx, 112 + i * 8);
    }
    for (const [i, idx] of [9, 8, 7, 6].entries()) {
      stepTo(idx, 148 - i * 8);
    }
    touchMove(root, 'gap', 95, 10);
    expect(letters[6].hasAttribute('data-active')).toBe(false);
    // La 05 debe encenderse como destino en la vuelta, no por una ida directa 00→10.
    stepTo(5, 68);
    expect(letters[5].hasAttribute('data-active')).toBe(true);
    for (const [i, idx] of [4, 3, 2, 1, 0].entries()) {
      stepTo(idx, 58 - i * 8);
    }
  });

  it('r → hueco → r en un solo gesto vuelve a activar la 05 como destino', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[5]);
    touchMove(root, 'gap', 95, 10);
    expect(letters[5].hasAttribute('data-active')).toBe(false);
    touchMove(root, letters[5], 50, 10);
    expect(letters[5].hasAttribute('data-active')).toBe(true);
  });

  it('salir del título permite reentrar en la misma letra sin puente ni letras no cruzadas', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[3]);
    expect(letters[3].hasAttribute('data-active')).toBe(true);
    flushSwipeExits();
    touchMove(root, null, 200, 200);
    expect(letters[3].hasAttribute('data-active')).toBe(false);
    touchMove(root, letters[3], 50, 10);
    expect(letters[3].hasAttribute('data-active')).toBe(true);
    for (const skipped of [letters[0], letters[1], letters[2], letters[10]]) {
      expect(skipped.hasAttribute('data-active')).toBe(false);
    }
  });

  it('pointerdown en el espacio interno activa data-touch-select-guard sin bloquear mouse', () => {
    const root = mountName();
    enablePointerCapture(root);
    initName();

    touchDownGap(root);
    expect(root.hasAttribute('data-touch-select-guard')).toBe(true);

    root.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', pointerId: 99 })
    );
    expect(root.hasAttribute('data-touch-select-guard')).toBe(false);

    touchEnd(root);
    expect(root.hasAttribute('data-touch-select-guard')).toBe(false);
  });

  it('el espacio interno del h1 no corta el barrido hacia atrás ni hacia delante', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    // Caso reproducible: 10 → 08 → hueco entre 05|06 → 02 → 00
    const backward = createActiveLetterLedger(letters);
    touchDown(letters[10]);
    backward.record();
    touchMove(root, letters[8], 120, 10);
    backward.record();
    touchMove(root, 'gap', 95, 10);
    backward.record();
    expect(letters[8].hasAttribute('data-active')).toBe(false);
    touchMove(root, letters[2], 40, 10);
    backward.record();
    touchMove(root, letters[0], 10, 10);
    backward.record();
    expect(backward.seen.size).toBe(letters.length);
    for (const idx of [3, 4, 5, 6, 7]) {
      expect(backward.seen.has(letters[idx])).toBe(true);
    }

    touchEnd(root, 'pointerup', 10, 10);
    flushSwipeExits();
    for (const letter of letters) expect(letter.hasAttribute('data-active')).toBe(false);

    // Gesto independiente hacia delante con el mismo hueco (sin puente falso tras el hueco)
    const forward = createActiveLetterLedger(letters);
    touchDown(letters[0]);
    forward.record();
    touchMove(root, letters[2], 40, 10);
    forward.record();
    touchMove(root, 'gap', 95, 10);
    forward.record();
    expect(letters[2].hasAttribute('data-active')).toBe(false);
    touchMove(root, letters[8], 120, 10);
    forward.record();
    touchMove(root, letters[10], 140, 10);
    forward.record();
    expect(forward.seen.size).toBe(letters.length);
    for (const idx of [3, 4, 5, 6, 7]) {
      expect(forward.seen.has(letters[idx])).toBe(true);
    }
  });

  it('un desplazamiento vertical dominante termina el gesto sin iluminar más letras', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);

    touchDown(letters[2], 10, 10);
    touchMove(root, letters[4], 12, 40);
    expect(letters[4].hasAttribute('data-active')).toBe(false);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(900);
    expect(letters[2].hasAttribute('data-active')).toBe(false);
  });

  it('un segundo dedo corta el seguimiento inmediatamente', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);

    touchDown(letters[1], 10, 10);
    touchMove(root, letters[5], 50, 10);
    flushSwipeExits();
    expect(letters[5].hasAttribute('data-active')).toBe(true);
    document.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        pointerType: 'touch',
        pointerId: TOUCH_POINTER_ID + 1,
        clientX: 0,
        clientY: 200
      })
    );
    flushSwipeExits();
    expect(letters[5].hasAttribute('data-active')).toBe(false);
  });

  it('touch activa data-touch-select-guard en el h1 y mouse lo retira en híbridos', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);

    touchDown(letters[1]);
    expect(root.hasAttribute('data-touch-select-guard')).toBe(true);

    root.dispatchEvent(
      new PointerEvent('pointerdown', { bubbles: true, pointerType: 'mouse', pointerId: 99 })
    );
    expect(root.hasAttribute('data-touch-select-guard')).toBe(false);

    touchEnd(root);
    expect(root.hasAttribute('data-touch-select-guard')).toBe(false);
  });

  it('pointerup no apaga letras intermedias antes del hold de cruce de 100 ms', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[0]);
    touchMove(root, letters[4], 50, 10);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    touchEnd(root);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(99);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(1);
    expect(letters[2].hasAttribute('data-active')).toBe(false);
  });

  it('las letras intermedias del barrido se ven al menos 100 ms antes de la salida', () => {
    const root = mountName();
    enablePointerCapture(root);
    const letters = lettersOf(root);
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[0]);
    touchMove(root, letters[4], 50, 10);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(99);
    expect(letters[2].hasAttribute('data-active')).toBe(true);
    vi.advanceTimersByTime(1);
    expect(letters[2].hasAttribute('data-active')).toBe(false);
    expect(letters[4].hasAttribute('data-active')).toBe(true);
  });

  it('lostpointercapture o fallo de captura no bloquean un segundo gesto', () => {
    const root = mountName();
    const letters = lettersOf(root);
    root.setPointerCapture = vi.fn(() => {
      throw new DOMException('capture failed');
    });
    root.releasePointerCapture = vi.fn();
    initName();
    vi.advanceTimersByTime(1200);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    touchDown(letters[0]);
    touchMove(root, letters[2], 40, 10);
    flushSwipeExits();
    root.dispatchEvent(
      new PointerEvent('lostpointercapture', {
        bubbles: false,
        pointerType: 'touch',
        pointerId: TOUCH_POINTER_ID
      })
    );
    flushSwipeExits();

    enablePointerCapture(root);
    touchDown(letters[5]);
    expect(letters[5].hasAttribute('data-active')).toBe(true);
    touchEnd(root);
    vi.advanceTimersByTime(900);
    expect(letters[5].hasAttribute('data-active')).toBe(false);
  });
});
