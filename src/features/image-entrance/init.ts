// Feature: entrada coordinada de las imágenes de contenido (work unit 3)
//
// Todas las imágenes de contenido reales —etiquetas <img> y medios visuales con
// role="img" (los fondos CSS de las tarjetas de proyecto y de los casos), sin
// las decorativas marcadas aria-hidden— entran de izquierda a derecha en la
// carga inicial y repiten la misma entrada cuando la ventana del navegador
// recupera el foco tras haberlo perdido. La animación vive en
// `styles/portfolio/image-entrance.css` y usa sólo opacidad y transformación:
// el layout no se recalcula. Con movimiento reducido —o sin matchMedia— la
// feature no se activa y las imágenes conservan su presentación normal.

const RUNNING_CLASS = 'image-entrance--run';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
/** Tope del stagger: con muchas imágenes, el retardo no crece sin límite. */
const MAX_STAGGER_INDEX = 8;

export function initImageEntrance(): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  if (typeof window.matchMedia !== 'function') return;
  if (window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

  // Imágenes de contenido reales: <img> y los medios visuales role="img". El
  // selector combinado devuelve cada nodo una sola vez y en orden de documento,
  // aunque cumpla ambas condiciones (p. ej. <img role="img">): querySelectorAll
  // no repite nodos. Los decorativos marcados aria-hidden quedan fuera, sean
  // <img> o role="img".
  const images = Array.from(
    document.querySelectorAll<HTMLElement>(
      'img:not([aria-hidden="true"]):not([data-image-entrance-skip]), [role="img"]:not([aria-hidden="true"]):not([data-image-entrance-skip])'
    )
  );
  if (!images.length) return;
  // Idempotencia: re-llamar no duplica listeners ni re-asigna índices.
  if (document.documentElement.dataset.imageEntranceBound === 'true') return;
  document.documentElement.dataset.imageEntranceBound = 'true';

  // El orden del documento es el orden visual izquierda→derecha de la página.
  // Se escribe como propiedad personalizada inline —la misma que lee
  // `animation-delay` en image-entrance.css— para que el índice impulse
  // directamente el stagger; un atributo data no alimenta calc() en CSS.
  images.forEach((image, index) => {
    image.style.setProperty('--image-entrance-index', String(Math.min(index, MAX_STAGGER_INDEX)));
  });

  const run = (): void => {
    // Reinicio limpio: quitar la clase, forzar reflow y volver a añadirla,
    // incluso si una entrada anterior sigue en curso.
    images.forEach((image) => {
      image.classList.remove(RUNNING_CLASS);
      void image.getBoundingClientRect();
    });
    images.forEach((image) => image.classList.add(RUNNING_CLASS));
  };

  run();

  // Replay sólo al recuperar el foco tras perderlo: el foco inicial de la
  // página no re-dispara la entrada y ningún otro evento la toca.
  let hasLeftWindow = false;
  window.addEventListener('blur', () => {
    hasLeftWindow = true;
  });
  window.addEventListener('focus', () => {
    if (!hasLeftWindow) return;
    hasLeftWindow = false;
    run();
  });
}
