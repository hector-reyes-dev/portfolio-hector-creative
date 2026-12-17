// Inicializador del hover letra→tile del nombre del Hero («Héctor Reyes»).
// Estado puramente efímero: no persiste datos, no importa features ni toca el tema.

/** Puntero fino capaz de hover: misma consulta que magnetic-hover y spotlight. */
const FINE_HOVER_QUERY = '(hover: hover) and (pointer: fine)';
/** Movimiento reducido: el efecto se desactiva por completo, como hero-emoji-burst. */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
/** Once letras del nombre (slots 00–10); otra cantidad significa raíz incompleta. */
const LETTER_COUNT = 11;
/** Delay de restauración al salir: reutiliza el token `release` (180 ms) de motion.css. */
const RESTORE_DELAY_MS = 180;
/** Base del tiempo que cada letra sostiene su tile en la entrada antes de empezar a desvanecerse. */
const ENTRANCE_HOLD_MS = 650;
/** Margen aleatorio sobre la base: cada letra empieza a desvanecerse en un instante distinto. */
const ENTRANCE_HOLD_JITTER_MS = 500;
/** Duración del desvanecido de salida de la entrada, más largo y suave que el fundido de hover. */
const ENTRANCE_EXIT_MS = 480;
/** Marca la letra mientras usa la curva de salida suave; el hover normal no la usa. */
const ENTRANCE_EXIT_ATTR = 'data-entrance-exit';
/** Cuánto sostiene su tile una letra tocada en pantalla táctil antes de desvanecerse. */
const TAP_HOLD_MS = 900;
/** Las tres variantes de tile de cada letra; el sorteo elige entre ellas. */
const TILE_VARIANTS = ['0', '1', '2'] as const;

/** Estado por letra: tiles perezosos y temporizadores de restauración/entrada pendientes. */
interface LetterState {
  /** Tiles decorativos (uno por variante), creados recién en la primera activación permitida. */
  tiles: HTMLElement[] | null;
  /** `setTimeout` de restauración de esta letra; se cancela al reentrar o desactivar. */
  restoreTimer: ReturnType<typeof setTimeout> | null;
  /** `setTimeout` que retira la curva de salida suave al terminar la transición de entrada. */
  entranceExitTimer: ReturnType<typeof setTimeout> | null;
}

/** Controller por raíz: posee sus tiles, timers, listeners y media queries. */
interface NameHoverController {
  root: HTMLElement;
  playEntrance(): void;
  destroy(): void;
}

const controllers = new WeakMap<HTMLElement, NameHoverController>();
const activeControllers = new Set<NameHoverController>();
/** Cleanup compartido: una segunda llamada a init devuelve esta misma función. */
let teardownAll: (() => void) | null = null;
/** El listener de foco de ventana para la entrada se registra una sola vez. */
let windowFocusBound = false;

/** Limpieza inocua para SSR o entornos sin `matchMedia`. */
function noopCleanup(): void {}

function createController(root: HTMLElement, letters: HTMLElement[]): NameHoverController {
  const letterStates = new Map<HTMLElement, LetterState>();
  for (const letter of letters) {
    letterStates.set(letter, { tiles: null, restoreTimer: null, entranceExitTimer: null });
  }

  const fineHover = window.matchMedia(FINE_HOVER_QUERY);
  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
  let destroyed = false;
  /** Puntero táctil/lápiz en seguimiento sobre el nombre; null si no hay gesto activo. */
  let touchPointerId: number | null = null;
  /** True tras el primer `pointermove` del gesto: las letras activas ya no sueltan por tap suelto. */
  let touchDragMode = false;
  /** Letras activadas en el gesto táctil en curso (evita re-sortear al permanecer encima). */
  const touchGestureLetters = new Set<HTMLElement>();
  /** Última letra muestreada en el gesto; null fuera del título rompe el puente al reentrar. */
  let lastTouchLetter: HTMLElement | null = null;

  const cancelRestore = (letter: HTMLElement): void => {
    const state = letterStates.get(letter);
    if (!state?.restoreTimer) return;
    clearTimeout(state.restoreTimer);
    state.restoreTimer = null;
  };

  /** Cancela el timer que retira la curva de salida suave y la quita ya mismo. */
  const cancelEntranceExit = (letter: HTMLElement): void => {
    const state = letterStates.get(letter);
    if (state?.entranceExitTimer) {
      clearTimeout(state.entranceExitTimer);
      state.entranceExitTimer = null;
    }
    letter.removeAttribute(ENTRANCE_EXIT_ATTR);
  };

  const ensureTiles = (letter: HTMLElement): void => {
    const state = letterStates.get(letter);
    if (!state || state.tiles) return;
    const tiles: HTMLElement[] = [];
    for (const variant of TILE_VARIANTS) {
      const tile = document.createElement('span');
      tile.className = 'hero__name-tile';
      tile.setAttribute('data-variant', variant);
      tile.setAttribute('aria-hidden', 'true');
      // Decorativo e inerte incluso antes de los estilos de la Unidad C.
      tile.style.pointerEvents = 'none';
      tile.style.userSelect = 'none';
      letter.appendChild(tile);
      tiles.push(tile);
    }
    state.tiles = tiles;
  };

  const removeTiles = (letter: HTMLElement): void => {
    const state = letterStates.get(letter);
    if (!state?.tiles) return;
    for (const tile of state.tiles) tile.remove();
    state.tiles = null;
  };

  /** Retiro inmediato de una letra: sin esperar los 180 ms ni dejar estado efímero. */
  const resetLetter = (letter: HTMLElement): void => {
    cancelRestore(letter);
    cancelEntranceExit(letter);
    letter.removeAttribute('data-active');
    letter.removeAttribute('data-active-variant');
    removeTiles(letter);
  };

  const handleEnter = (event: PointerEvent): void => {
    const letter = event.currentTarget;
    if (!(letter instanceof HTMLElement) || event.pointerType !== 'mouse') return;
    if (!fineHover.matches || reducedMotion.matches) return;
    // Reentrada: cancela la restauración pendiente sin mostrar el texto original. Si la letra
    // seguía desvaneciéndose de la entrada, el hover manual retoma la curva rápida habitual.
    cancelRestore(letter);
    cancelEntranceExit(letter);
    ensureTiles(letter);
    // Sorteo independiente por activación: no alterna ni reutiliza un resultado previo.
    letter.setAttribute(
      'data-active-variant',
      String(Math.floor(Math.random() * TILE_VARIANTS.length))
    );
    // `data-active` nunca se retira entre variantes: solo cruzan las opacidades de los tiles.
    letter.setAttribute('data-active', '');
  };

  const handleLeave = (event: PointerEvent): void => {
    const letter = event.currentTarget;
    if (!(letter instanceof HTMLElement) || !letter.hasAttribute('data-active')) return;
    cancelRestore(letter);
    const state = letterStates.get(letter);
    if (!state) return;
    state.restoreTimer = setTimeout(() => {
      state.restoreTimer = null;
      letter.removeAttribute('data-active');
    }, RESTORE_DELAY_MS);
  };

  const handleEnvironmentChange = (): void => {
    // Volver a un entorno válido no autoactiva ninguna letra: exige un nuevo pointerenter.
    clearTouchGesture();
    if (fineHover.matches && !reducedMotion.matches) return;
    for (const letter of letterStates.keys()) resetLetter(letter);
  };

  /** Retiro tras `holdMs` con curva suave; no re-sortea ni exige que la letra estuviera inactiva. */
  const scheduleTouchRelease = (letter: HTMLElement, holdMs: number): void => {
    cancelRestore(letter);
    const state = letterStates.get(letter);
    if (!state || !letter.hasAttribute('data-active')) return;
    state.restoreTimer = setTimeout(() => {
      state.restoreTimer = null;
      letter.setAttribute(ENTRANCE_EXIT_ATTR, '');
      letter.removeAttribute('data-active');
      state.entranceExitTimer = setTimeout(() => {
        state.entranceExitTimer = null;
        letter.removeAttribute(ENTRANCE_EXIT_ATTR);
      }, ENTRANCE_EXIT_MS);
    }, holdMs);
  };

  /**
   * Muestra bajo el dedo: letra, hueco interno del h1 (espacio entre palabras) o fuera del título.
   * El hueco interno no rompe el barrido; salir del `[data-hero-name]` sí corta el puente.
   */
  const touchSampleAtPoint = (
    clientX: number,
    clientY: number
  ): HTMLElement | 'internal-gap' | null => {
    const hit = document.elementFromPoint(clientX, clientY);
    if (!(hit instanceof Element)) return null;
    const letter = hit.closest('[data-hero-name-letter]');
    if (letter instanceof HTMLElement && root.contains(letter)) return letter;
    if (hit.closest('[data-hero-name]') === root) return 'internal-gap';
    return null;
  };

  const letterIndex = (letter: HTMLElement): number => letters.indexOf(letter);

  /** Rellena letras intermedias entre dos índices del título (misma línea, ambos extremos en letra). */
  const activateLetterRange = (fromIdx: number, toIdx: number): void => {
    const start = Math.min(fromIdx, toIdx);
    const end = Math.max(fromIdx, toIdx);
    for (let i = start; i <= end; i++) activateTouchLetter(letters[i]);
  };

  /** Activa según el punto actual y rellena huecos solo entre dos letras consecutivas del gesto. */
  const sweepTouchAt = (clientX: number, clientY: number): void => {
    const sample = touchSampleAtPoint(clientX, clientY);
    if (sample === 'internal-gap') return;
    if (sample && lastTouchLetter) {
      const fromIdx = letterIndex(lastTouchLetter);
      const toIdx = letterIndex(sample);
      if (fromIdx !== -1 && toIdx !== -1) activateLetterRange(fromIdx, toIdx);
    } else if (sample) {
      activateTouchLetter(sample);
    }
    if (sample) lastTouchLetter = sample;
    else lastTouchLetter = null;
  };

  const unbindDocumentTouchListeners = (): void => {
    document.removeEventListener('pointermove', onDocumentPointerMove);
    document.removeEventListener('pointerup', onDocumentPointerUp);
    document.removeEventListener('pointercancel', onDocumentPointerUp);
    root.removeEventListener('lostpointercapture', onLostPointerCapture);
  };

  const clearTouchGesture = (): void => {
    const capturedId = touchPointerId;
    touchPointerId = null;
    touchDragMode = false;
    touchGestureLetters.clear();
    lastTouchLetter = null;
    unbindDocumentTouchListeners();
    if (capturedId !== null && typeof root.releasePointerCapture === 'function') {
      try {
        root.releasePointerCapture(capturedId);
      } catch {
        // El puntero ya pudo soltarse antes del release explícito.
      }
    }
  };

  /** Activa una letra táctil sin re-sortear si ya participó en este gesto. */
  const activateTouchLetter = (letter: HTMLElement): void => {
    if (destroyed || reducedMotion.matches) return;
    if (touchGestureLetters.has(letter) && letter.hasAttribute('data-active')) return;
    cancelRestore(letter);
    cancelEntranceExit(letter);
    ensureTiles(letter);
    if (!letter.hasAttribute('data-active')) {
      letter.setAttribute(
        'data-active-variant',
        String(Math.floor(Math.random() * TILE_VARIANTS.length))
      );
      letter.setAttribute('data-active', '');
    }
    touchGestureLetters.add(letter);
  };

  /** Activa una letra con variante al azar y la suelta tras `holdMs` con la curva suave de salida. */
  const showThenRelease = (letter: HTMLElement, holdMs: () => number): void => {
    cancelRestore(letter);
    cancelEntranceExit(letter);
    ensureTiles(letter);
    letter.setAttribute(
      'data-active-variant',
      String(Math.floor(Math.random() * TILE_VARIANTS.length))
    );
    letter.setAttribute('data-active', '');

    const state = letterStates.get(letter);
    if (!state) return;
    state.restoreTimer = setTimeout(() => {
      state.restoreTimer = null;
      letter.setAttribute(ENTRANCE_EXIT_ATTR, '');
      letter.removeAttribute('data-active');
      state.entranceExitTimer = setTimeout(() => {
        state.entranceExitTimer = null;
        letter.removeAttribute(ENTRANCE_EXIT_ATTR);
      }, ENTRANCE_EXIT_MS);
    }, holdMs());
  };

  /**
   * Muestra las once letras con su tile a la vez —carga inicial o retorno de foco de
   * la ventana—, también en pantallas táctiles. Cada letra sostiene su tile un tiempo
   * propio (base + margen aleatorio) y luego se desvanece por su cuenta con una curva
   * más larga y suave que el fundido rápido del hover, así el retorno al texto ocurre
   * letra a letra, no de golpe. Solo el movimiento reducido la desactiva.
   */
  const playEntrance = (): void => {
    if (destroyed || reducedMotion.matches) return;
    for (const letter of letterStates.keys()) {
      showThenRelease(letter, () => ENTRANCE_HOLD_MS + Math.random() * ENTRANCE_HOLD_JITTER_MS);
    }
  };

  const bindDocumentTouchListeners = (): void => {
    document.addEventListener('pointermove', onDocumentPointerMove);
    document.addEventListener('pointerup', onDocumentPointerUp);
    document.addEventListener('pointercancel', onDocumentPointerUp);
    root.addEventListener('lostpointercapture', onLostPointerCapture);
  };

  const handleTouchMove = (event: PointerEvent): void => {
    if (touchPointerId === null || event.pointerId !== touchPointerId) return;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (!touchDragMode) {
      touchDragMode = true;
      for (const touched of touchGestureLetters) {
        cancelRestore(touched);
        cancelEntranceExit(touched);
      }
    }
    sweepTouchAt(event.clientX, event.clientY);
  };

  const finishTouchGesture = (event: PointerEvent): void => {
    if (touchPointerId === null || event.pointerId !== touchPointerId) return;
    if (touchDragMode) {
      for (const touched of touchGestureLetters) {
        if (touched.hasAttribute('data-active')) scheduleTouchRelease(touched, TAP_HOLD_MS);
      }
    }
    clearTouchGesture();
  };

  function onDocumentPointerMove(event: PointerEvent): void {
    handleTouchMove(event);
  }

  function onDocumentPointerUp(event: PointerEvent): void {
    finishTouchGesture(event);
  }

  function onLostPointerCapture(event: PointerEvent): void {
    finishTouchGesture(event);
  }

  /** Toque o lápiz: tap individual o inicio de arrastre que sigue el dedo entre letras. */
  const handleTap = (event: PointerEvent): void => {
    const letter = event.currentTarget;
    if (!(letter instanceof HTMLElement) || destroyed || reducedMotion.matches) return;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (touchPointerId !== null) return;
    touchPointerId = event.pointerId;
    touchDragMode = false;
    touchGestureLetters.clear();
    lastTouchLetter = letter;
    activateTouchLetter(letter);
    scheduleTouchRelease(letter, TAP_HOLD_MS);
    bindDocumentTouchListeners();
    if (typeof root.setPointerCapture === 'function') {
      try {
        root.setPointerCapture(event.pointerId);
      } catch {
        // Sin captura el seguimiento sigue vía listeners de document.
      }
    }
  };

  // `pointerenter` no burbujea: un listener por letra, sin delegación global.
  for (const letter of letterStates.keys()) {
    letter.addEventListener('pointerenter', handleEnter);
    letter.addEventListener('pointerleave', handleLeave);
    letter.addEventListener('pointerdown', handleTap);
  }
  fineHover.addEventListener('change', handleEnvironmentChange);
  reducedMotion.addEventListener('change', handleEnvironmentChange);

  const controller: NameHoverController = {
    root,
    playEntrance,
    destroy() {
      if (destroyed) return;
      destroyed = true;
      for (const letter of letterStates.keys()) resetLetter(letter);
      clearTouchGesture();
      for (const letter of letterStates.keys()) {
        letter.removeEventListener('pointerenter', handleEnter);
        letter.removeEventListener('pointerleave', handleLeave);
        letter.removeEventListener('pointerdown', handleTap);
      }
      unbindDocumentTouchListeners();
      fineHover.removeEventListener('change', handleEnvironmentChange);
      reducedMotion.removeEventListener('change', handleEnvironmentChange);
      controllers.delete(root);
      activeControllers.delete(controller);
    },
  };
  return controller;
}

/**
 * Inicializa el efecto de hover del nombre del Hero. SSR-safe: al importar nada
 * accede a `document`/`window`, y al invocar sin DOM o sin `matchMedia` retorna
 * un cleanup inocuo. El estado se guarda por raíz en un `WeakMap`: una segunda
 * llamada no agrega listeners y devuelve el mismo cleanup. Una raíz con otra
 * cantidad de letras que las once del contrato queda como no-op, sin listeners
 * parciales. El cleanup cancela timers, retira listeners, tiles y atributos
 * efímeros, y permite reinit posterior en DOM nuevo o reemplazado.
 */
export function initHeroNameHover(): () => void {
  if (
    typeof document === 'undefined' ||
    typeof window === 'undefined' ||
    typeof window.matchMedia !== 'function'
  ) {
    return noopCleanup;
  }

  let boundNewRoot = false;
  const newControllers: NameHoverController[] = [];
  document.querySelectorAll<HTMLElement>('[data-hero-name]').forEach((root) => {
    if (controllers.has(root)) return;
    const letters = root.querySelectorAll<HTMLElement>('[data-hero-name-letter]');
    if (letters.length !== LETTER_COUNT) return;
    const controller = createController(root, Array.from(letters));
    controllers.set(root, controller);
    activeControllers.add(controller);
    newControllers.push(controller);
    boundNewRoot = true;
  });

  if (!boundNewRoot && !teardownAll) return noopCleanup;
  if (!teardownAll) {
    teardownAll = () => {
      for (const controller of [...activeControllers]) controller.destroy();
      activeControllers.clear();
    };
  }

  // Primera vista: cada raíz recién vinculada muestra sus tiles de inmediato,
  // igual que la entrada de imágenes de contenido.
  for (const controller of newControllers) controller.playEntrance();

  // Un único listener global de foco de ventana, compartido por todas las raíces:
  // repite la entrada solo al volver tras haber perdido el foco, nunca en el foco inicial.
  if (!windowFocusBound) {
    windowFocusBound = true;
    let hasLeftWindow = false;
    window.addEventListener('blur', () => {
      hasLeftWindow = true;
    });
    window.addEventListener('focus', () => {
      if (!hasLeftWindow) return;
      hasLeftWindow = false;
      for (const controller of activeControllers) controller.playEntrance();
    });
  }

  return teardownAll;
}
