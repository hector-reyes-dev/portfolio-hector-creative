// Feature: cursor personalizado de acento primario (work unit 3)
//
// Círculo de color primario que sigue al puntero en dispositivos con hover
// fino. Sobre contenido interactivo u operable se desvanece al 30 % de
// opacidad y crece al 120 % (reglas en `styles/portfolio/custom-cursor.css`).
// Sólo se activa con (hover: hover) y (pointer: fine) y sin movimiento
// reducido: en táctil, con movimiento reducido o sin matchMedia el cursor
// nativo se conserva intacto. El punto es puramente decorativo: aria-hidden y
// pointer-events: none, y nunca roba hover ni clics.

const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Semántica exacta de "contenido interactivo u operable": enlaces reales,
 * controles nativos y ARIA, campos de formulario, summaries, etiquetas,
 * imanes magnéticos existentes y paradas de tabulación reales
 * (tabindex="-1" no es operable por teclado y no cuenta).
 */
const HOVERABLE_SELECTOR = [
  'a[href]',
  'button',
  '[role="button"]',
  '[role="link"]',
  '[role="tab"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="option"]',
  'input',
  'select',
  'textarea',
  'summary',
  'label',
  '[data-magnet]',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

export function initCustomCursor(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (typeof window.matchMedia !== 'function') return;
  if (!window.matchMedia(FINE_POINTER_QUERY).matches) return;
  if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
  // Idempotencia: re-llamar no crea un segundo punto ni duplica listeners.
  if (document.documentElement.dataset.customCursorBound === 'true') return;

  document.documentElement.dataset.customCursorBound = 'true';
  // La clase habilita `cursor: none` en CSS: sin ella, el cursor nativo queda.
  document.documentElement.classList.add('has-custom-cursor');

  const cursor = document.createElement('div');
  // Oculto hasta el primer movimiento: la posición inicial del puntero no se
  // conoce sin un evento y un punto suelto en la esquina sería ruido.
  cursor.className = 'custom-cursor is-hidden';
  cursor.setAttribute('aria-hidden', 'true');
  const dot = document.createElement('span');
  dot.className = 'custom-cursor__dot';
  cursor.appendChild(dot);
  document.body.appendChild(cursor);

  let latestX = 0;
  let latestY = 0;
  let frameScheduled = false;

  const render = (): void => {
    frameScheduled = false;
    // translate3d: el punto flota sobre la página sin participar del layout.
    cursor.style.transform = `translate3d(${latestX}px, ${latestY}px, 0)`;
  };

  const scheduleRender = (): void => {
    if (frameScheduled) return;
    frameScheduled = true;
    // Sin rAF (entornos mínimos) se pinta en línea: siempre la última posición.
    if (typeof window.requestAnimationFrame === 'function') {
      window.requestAnimationFrame(render);
    } else {
      render();
    }
  };

  window.addEventListener('pointermove', (event) => {
    latestX = event.clientX;
    latestY = event.clientY;
    cursor.classList.remove('is-hidden');
    scheduleRender();
  });

  // Salir de la ventana oculta el punto (relatedTarget nulo); volver a moverse
  // lo devuelve. Un pointerout hacia otro elemento de la página no oculta.
  document.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) cursor.classList.add('is-hidden');
  });

  // pointerover por elemento: cubre entrada y salida de hoverables sin
  // rastrear pares pointerover/pointerout ni depender de :hover en CSS.
  document.addEventListener('pointerover', (event) => {
    const target = event.target instanceof Element ? event.target : null;
    cursor.classList.toggle('is-hovering', Boolean(target?.closest(HOVERABLE_SELECTOR)));
  });
}
