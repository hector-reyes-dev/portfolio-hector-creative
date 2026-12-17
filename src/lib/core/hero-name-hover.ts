// Inicializador del hover letra→tile del nombre del Hero («Héctor Reyes»).
// Estado puramente efímero: no persiste datos, no importa features ni toca el tema.

/** Puntero fino capaz de hover: misma consulta que magnetic-hover y spotlight. */
const FINE_HOVER_QUERY = '(hover: hover) and (pointer: fine)';
/** Movimiento reducido: el efecto se desactiva por completo, como hero-emoji-burst. */
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
/** Once letras del nombre (slots 00–10); otra cantidad significa raíz incompleta. */
const LETTER_COUNT = 11;
/** Delay de restauración al salir con mouse: token `release` (180 ms) de motion.css. */
const RESTORE_DELAY_MS = 180;
/** Base del tiempo que cada letra sostiene su tile en la entrada antes de empezar a desvanecerse. */
const ENTRANCE_HOLD_MS = 650;
/** Margen aleatorio sobre la base: cada letra empieza a desvanecerse en un instante distinto. */
const ENTRANCE_HOLD_JITTER_MS = 500;
/** Duración del desvanecido de salida táctil y de la entrada, más largo que el hover de mouse. */
const ENTRANCE_EXIT_MS = 480;
/** Marca la letra mientras usa la curva de salida suave; el hover de mouse no la usa. */
const ENTRANCE_EXIT_ATTR = 'data-entrance-exit';
/** Tap sin arrastre: el tile se sostiene 900 ms antes de la salida suave. */
const TAP_HOLD_MS = 900;
/** A partir de este desplazamiento (>=) el gesto deja de ser tap y se evalúa swipe. */
const TAP_SLOP_PX = 10;
/** Visibilidad mínima de letras intermedias en barrido rápido antes de la salida suave. */
const SWIPE_CROSSING_HOLD_MS = 100;
/** Marca en el h1 que un touch/pen real está activo (híbridos: no usa media query). */
const TOUCH_SELECT_GUARD_ATTR = 'data-touch-select-guard';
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
  /** Retiro diferido de una letra cruzada en swipe para no apagar en el mismo frame. */
  swipeExitTimer: ReturnType<typeof setTimeout> | null;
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
    letterStates.set(letter, {
      tiles: null,
      restoreTimer: null,
      entranceExitTimer: null,
      swipeExitTimer: null
    });
  }

  const fineHover = window.matchMedia(FINE_HOVER_QUERY);
  const reducedMotion = window.matchMedia(REDUCED_MOTION_QUERY);
  let destroyed = false;
  let touchPointerId: number | null = null;
  let touchSwipeMode = false;
  let touchStartX = 0;
  let touchStartY = 0;
  const touchGestureLetters = new Set<HTMLElement>();
  let lastTouchLetter: HTMLElement | null = null;
  /** Letra bajo el dedo durante un swipe; las demás van saliendo con ENTRANCE_EXIT_MS. */
  let touchActiveLetter: HTMLElement | null = null;
  /**
   * Origen apagado al entrar en hueco interno: se omite solo en la siguiente interpolación
   * (como origen intermedio), pero puede volver a encenderse como destino.
   */
  let gapExcludedLetter: HTMLElement | null = null;

  const setTouchSelectGuard = (): void => {
    root.setAttribute(TOUCH_SELECT_GUARD_ATTR, '');
  };

  const clearTouchSelectGuard = (): void => {
    root.removeAttribute(TOUCH_SELECT_GUARD_ATTR);
  };

  const captureTouchPointer = (pointerId: number): void => {
    if (typeof root.setPointerCapture !== 'function') return;
    try {
      root.setPointerCapture(pointerId);
    } catch {
      // Sin captura el seguimiento sigue vía listeners de document.
    }
  };

  const beginTouchGesture = (event: PointerEvent, initialLetter: HTMLElement | null): void => {
    touchPointerId = event.pointerId;
    touchSwipeMode = false;
    touchStartX = event.clientX;
    touchStartY = event.clientY;
    touchGestureLetters.clear();
    gapExcludedLetter = null;
    setTouchSelectGuard();
    bindDocumentTouchListeners();
    captureTouchPointer(event.pointerId);
    if (reducedMotion.matches) return;
    if (initialLetter) {
      lastTouchLetter = initialLetter;
      touchActiveLetter = initialLetter;
      activateTouchLetter(initialLetter);
      return;
    }
    lastTouchLetter = null;
    touchActiveLetter = null;
  };

  const handleRootPointerDown = (event: PointerEvent): void => {
    if (event.pointerType === 'mouse') {
      clearTouchSelectGuard();
      return;
    }
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (touchPointerId !== null) return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest('[data-hero-name-letter]')) return;
    if (!(target instanceof Node) || !root.contains(target)) return;
    beginTouchGesture(event, null);
  };

  const cancelRestore = (letter: HTMLElement): void => {
    const state = letterStates.get(letter);
    if (!state?.restoreTimer) return;
    clearTimeout(state.restoreTimer);
    state.restoreTimer = null;
  };

  const cancelSwipeExit = (letter: HTMLElement): void => {
    const state = letterStates.get(letter);
    if (!state?.swipeExitTimer) return;
    clearTimeout(state.swipeExitTimer);
    state.swipeExitTimer = null;
  };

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

  const resetLetter = (letter: HTMLElement): void => {
    cancelRestore(letter);
    cancelSwipeExit(letter);
    cancelEntranceExit(letter);
    letter.removeAttribute('data-active');
    letter.removeAttribute('data-active-variant');
    removeTiles(letter);
  };

  const handleEnter = (event: PointerEvent): void => {
    const letter = event.currentTarget;
    if (!(letter instanceof HTMLElement) || event.pointerType !== 'mouse') return;
    if (!fineHover.matches || reducedMotion.matches) return;
    cancelRestore(letter);
    cancelEntranceExit(letter);
    ensureTiles(letter);
    letter.setAttribute(
      'data-active-variant',
      String(Math.floor(Math.random() * TILE_VARIANTS.length))
    );
    letter.setAttribute('data-active', '');
  };

  const handleLeave = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse') return;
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
    clearTouchGesture();
    if (fineHover.matches && !reducedMotion.matches) return;
    for (const letter of letterStates.keys()) resetLetter(letter);
  };

  const scheduleTouchRelease = (letter: HTMLElement, holdMs: number): void => {
    cancelRestore(letter);
    cancelSwipeExit(letter);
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

  const lettersShareLine = (a: HTMLElement, b: HTMLElement): boolean => {
    const ra = a.getBoundingClientRect();
    const rb = b.getBoundingClientRect();
    // jsdom no maqueta cajas: el contrato del Hero es una sola línea de once letras.
    if (ra.height === 0 && rb.height === 0) return true;
    const lineTolerance = Math.min(ra.height, rb.height) * 0.5;
    return Math.abs(ra.top - rb.top) < lineTolerance;
  };

  const activateTouchLetter = (letter: HTMLElement): void => {
    if (destroyed || reducedMotion.matches) return;
    if (touchGestureLetters.has(letter) && letter.hasAttribute('data-active')) return;
    cancelRestore(letter);
    cancelSwipeExit(letter);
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

  /** Salida suave inmediata al cruzar otra letra en swipe (sin el delay de 900 ms del tap). */
  const releaseTouchLetterNow = (letter: HTMLElement): void => {
    cancelRestore(letter);
    cancelSwipeExit(letter);
    const state = letterStates.get(letter);
    if (!state || !letter.hasAttribute('data-active')) return;
    letter.setAttribute(ENTRANCE_EXIT_ATTR, '');
    letter.removeAttribute('data-active');
    state.entranceExitTimer = setTimeout(() => {
      state.entranceExitTimer = null;
      letter.removeAttribute(ENTRANCE_EXIT_ATTR);
    }, ENTRANCE_EXIT_MS);
  };

  const scheduleSwipeLetterExit = (letter: HTMLElement, holdBeforeExitMs = 0): void => {
    if (letter === touchActiveLetter) return;
    const state = letterStates.get(letter);
    if (!state || !letter.hasAttribute('data-active')) return;
    cancelSwipeExit(letter);
    state.swipeExitTimer = setTimeout(() => {
      state.swipeExitTimer = null;
      if (letter === touchActiveLetter) return;
      releaseTouchLetterNow(letter);
    }, holdBeforeExitMs);
  };

  /** Hueco interno: suelta la letra bajo el dedo pero conserva el último índice para interpolar. */
  const leaveTouchInternalGap = (): void => {
    if (!touchActiveLetter) return;
    const leaving = touchActiveLetter;
    gapExcludedLetter = leaving;
    touchActiveLetter = null;
    cancelSwipeExit(leaving);
    releaseTouchLetterNow(leaving);
  };

  /** Fuera del h1: corta el puente y borra el último índice. */
  const leaveTouchTitle = (): void => {
    if (touchActiveLetter) {
      const leaving = touchActiveLetter;
      cancelSwipeExit(leaving);
      releaseTouchLetterNow(leaving);
    }
    touchActiveLetter = null;
    lastTouchLetter = null;
    gapExcludedLetter = null;
  };

  const activateLetterRange = (
    fromIdx: number,
    toIdx: number,
    rangeExclude: HTMLElement | null = null
  ): void => {
    const fromLetter = letters[fromIdx];
    const toLetter = letters[toIdx];
    if (!fromLetter || !toLetter) return;
    if (!lettersShareLine(fromLetter, toLetter)) {
      const previous = touchActiveLetter;
      activateTouchLetter(toLetter);
      touchActiveLetter = toLetter;
      if (previous && previous !== toLetter) scheduleSwipeLetterExit(previous);
      return;
    }
    const start = Math.min(fromIdx, toIdx);
    const end = Math.max(fromIdx, toIdx);
    for (let i = start; i <= end; i++) {
      const letter = letters[i];
      if (rangeExclude && letter === rangeExclude && letter !== toLetter) continue;
      activateTouchLetter(letter);
    }
    touchActiveLetter = toLetter;
    for (let i = start; i <= end; i++) {
      if (letters[i] !== toLetter) {
        scheduleSwipeLetterExit(letters[i], SWIPE_CROSSING_HOLD_MS);
      }
    }
  };

  const sweepTouchAt = (clientX: number, clientY: number): void => {
    const sample = touchSampleAtPoint(clientX, clientY);
    if (sample === 'internal-gap') {
      leaveTouchInternalGap();
      return;
    }
    if (sample === null) {
      leaveTouchTitle();
      return;
    }
    if (lastTouchLetter) {
      const fromIdx = letterIndex(lastTouchLetter);
      const toIdx = letterIndex(sample);
      if (fromIdx !== -1 && toIdx !== -1) {
        const rangeExclude = gapExcludedLetter;
        gapExcludedLetter = null;
        activateLetterRange(fromIdx, toIdx, rangeExclude);
      }
    } else {
      const previous = touchActiveLetter;
      activateTouchLetter(sample);
      touchActiveLetter = sample;
      if (previous && previous !== sample) scheduleSwipeLetterExit(previous);
    }
    lastTouchLetter = sample;
  };

  const scheduleTapReleaseForGesture = (): void => {
    for (const letter of touchGestureLetters) {
      if (letter.hasAttribute('data-active')) scheduleTouchRelease(letter, TAP_HOLD_MS);
    }
  };

  const exitSwipeLetters = (): void => {
    for (const letter of touchGestureLetters) {
      if (letter.hasAttribute('data-active')) releaseTouchLetterNow(letter);
    }
  };

  /** Al soltar: la letra bajo el dedo sale ya; las intermedias con retardo de cruce terminan su hold. */
  const finishSwipeGestureReleases = (): void => {
    const fingerLetter = touchActiveLetter;
    touchActiveLetter = null;
    for (const letter of touchGestureLetters) {
      if (!letter.hasAttribute('data-active')) continue;
      const state = letterStates.get(letter);
      if (state?.swipeExitTimer) continue;
      if (letter === fingerLetter) releaseTouchLetterNow(letter);
    }
  };

  const unbindDocumentTouchListeners = (): void => {
    document.removeEventListener('pointermove', onDocumentPointerMove);
    document.removeEventListener('pointerup', onDocumentPointerUp);
    document.removeEventListener('pointercancel', onDocumentPointerUp);
    document.removeEventListener('pointerdown', onDocumentPointerDown);
    root.removeEventListener('lostpointercapture', onLostPointerCapture);
  };

  const clearTouchGesture = (): void => {
    const capturedId = touchPointerId;
    touchPointerId = null;
    touchSwipeMode = false;
    touchGestureLetters.clear();
    gapExcludedLetter = null;
    lastTouchLetter = null;
    touchActiveLetter = null;
    clearTouchSelectGuard();
    unbindDocumentTouchListeners();
    if (capturedId !== null && typeof root.releasePointerCapture === 'function') {
      try {
        root.releasePointerCapture(capturedId);
      } catch {
        // El puntero ya pudo soltarse antes del release explícito.
      }
    }
  };

  const showThenRelease = (letter: HTMLElement, holdMs: () => number): void => {
    cancelRestore(letter);
    cancelSwipeExit(letter);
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
    document.addEventListener('pointerdown', onDocumentPointerDown);
    root.addEventListener('lostpointercapture', onLostPointerCapture);
  };

  const beginSwipeMode = (): void => {
    if (touchSwipeMode) return;
    touchSwipeMode = true;
    for (const touched of touchGestureLetters) {
      cancelRestore(touched);
      cancelEntranceExit(touched);
    }
  };

  const abortVerticalScrollGesture = (): void => {
    const wasTap = !touchSwipeMode;
    const toRelease = wasTap ? [...touchGestureLetters] : [];
    if (touchSwipeMode) exitSwipeLetters();
    clearTouchGesture();
    if (wasTap) {
      for (const letter of toRelease) {
        if (letter.hasAttribute('data-active')) scheduleTouchRelease(letter, TAP_HOLD_MS);
      }
    }
  };

  const handleTouchMove = (event: PointerEvent): void => {
    if (touchPointerId === null || event.pointerId !== touchPointerId) return;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;

    const dx = event.clientX - touchStartX;
    const dy = event.clientY - touchStartY;
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);

    if (!touchSwipeMode && (absDx >= TAP_SLOP_PX || absDy >= TAP_SLOP_PX)) {
      if (absDy > absDx) {
        abortVerticalScrollGesture();
        return;
      }
      beginSwipeMode();
    }

    if (!touchSwipeMode) return;
    sweepTouchAt(event.clientX, event.clientY);
  };

  const finishTouchGesture = (event: PointerEvent): void => {
    if (touchPointerId === null || event.pointerId !== touchPointerId) return;
    if (touchSwipeMode) finishSwipeGestureReleases();
    else scheduleTapReleaseForGesture();
    clearTouchGesture();
  };

  function onDocumentPointerMove(event: PointerEvent): void {
    handleTouchMove(event);
  }

  function onDocumentPointerUp(event: PointerEvent): void {
    finishTouchGesture(event);
  }

  function onDocumentPointerDown(event: PointerEvent): void {
    if (touchPointerId === null || event.pointerId === touchPointerId) return;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (touchSwipeMode) exitSwipeLetters();
    else scheduleTapReleaseForGesture();
    clearTouchGesture();
  }

  function onLostPointerCapture(event: PointerEvent): void {
    if (touchPointerId === null || event.pointerId !== touchPointerId) return;
    if (touchSwipeMode) finishSwipeGestureReleases();
    else scheduleTapReleaseForGesture();
    clearTouchGesture();
  }

  const handleTap = (event: PointerEvent): void => {
    const letter = event.currentTarget;
    if (!(letter instanceof HTMLElement) || destroyed) return;
    if (event.pointerType !== 'touch' && event.pointerType !== 'pen') return;
    if (touchPointerId !== null) return;
    beginTouchGesture(event, letter);
  };

  root.addEventListener('pointerdown', handleRootPointerDown);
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
      root.removeEventListener('pointerdown', handleRootPointerDown);
      clearTouchSelectGuard();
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
    }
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

  for (const controller of newControllers) controller.playEntrance();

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