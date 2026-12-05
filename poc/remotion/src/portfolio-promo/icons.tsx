import type {ReactNode} from 'react';

export const Svg = ({size, children, stroke = 1.7}: {size: number; children: ReactNode; stroke?: number}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={stroke}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
  >
    {children}
  </svg>
);

// Iconos de los 3 servicios (pluma, código, globo), en el orden del sitio.
export const ServiceIcon = ({index, size}: {index: number; size: number}) => (
  <Svg size={size}>
    {index === 0 && <path d="M4 20l4.5-1 10.2-10.2a2.1 2.1 0 0 0-3-3L5.5 16 4 20z M14 8l3 3" />}
    {index === 1 && <path d="M8.5 7l-5 5 5 5 M15.5 7l5 5-5 5 M13.5 5l-3 14" />}
    {index >= 2 && (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M3.5 12h17 M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5z" />
      </>
    )}
  </Svg>
);

// Trazos de navegación de src/lib/core/site-content.ts (idlePath), en el orden del dock.
export const DOCK_PATHS = [
  'M 12 11.6 Q 9.3 11.6 9.3 8.3 Q 9.3 5 12 5 Q 14.7 5 14.7 8.3 Q 14.7 11.6 12 11.6 Z M 5.5 19.5 Q 5.5 13.6 12 13.6 Q 18.5 13.6 18.5 19.5',
  'M 11 5.5 L 12.45 9.55 L 16.5 11 L 12.45 12.45 L 11 16.5 L 9.55 12.45 L 5.5 11 L 9.55 9.55 Z M 18 4 L 18.7 5.9 L 20.6 6.6 L 18.7 7.3 L 18 9.2 L 17.3 7.3 L 15.4 6.6 L 17.3 5.9 Z',
  'M 3.5 9.8 Q 3.5 8 5.3 8 L 18.7 8 Q 20.5 8 20.5 9.8 L 20.5 16.7 Q 20.5 18.5 18.7 18.5 L 5.3 18.5 Q 3.5 18.5 3.5 16.7 Z M 9 8 L 9 6.2 Q 9 4.4 10.8 4.4 L 13.2 4.4 Q 15 4.4 15 6.2 L 15 8 M 3.5 13.2 L 20.5 13.2',
  'M 5.5 4 L 9 4 Q 10.5 4 10.5 5.5 L 10.5 9 Q 10.5 10.5 9 10.5 L 5.5 10.5 Q 4 10.5 4 9 L 4 5.5 Q 4 4 5.5 4 Z M 15 4 L 18.5 4 Q 20 4 20 5.5 L 20 9 Q 20 10.5 18.5 10.5 L 15 10.5 Q 13.5 10.5 13.5 9 L 13.5 5.5 Q 13.5 4 15 4 Z M 5.5 13.5 L 9 13.5 Q 10.5 13.5 10.5 15 L 10.5 18.5 Q 10.5 20 9 20 L 5.5 20 Q 4 20 4 18.5 L 4 15 Q 4 13.5 5.5 13.5 Z M 15 13.5 L 18.5 13.5 Q 20 13.5 20 15 L 20 18.5 Q 20 20 18.5 20 L 15 20 Q 13.5 20 13.5 18.5 L 13.5 15 Q 13.5 13.5 15 13.5 Z',
  'M 4 6.4 Q 4 5.5 4.9 5.5 L 19.1 5.5 Q 20 5.5 20 6.4 L 20 17.6 Q 20 18.5 19.1 18.5 L 4.9 18.5 Q 4 18.5 4 17.6 Z M 4.7 6.7 L 12 12.4 L 19.3 6.7'
] as const;

export const ArrowUpRight = ({size}: {size: number}) => (
  <Svg size={size} stroke={2}>
    <path d="M7 17L17 7 M8.5 7H17v8.5" />
  </Svg>
);

export const Check = ({size}: {size: number}) => (
  <Svg size={size} stroke={2.4}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
