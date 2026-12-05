import type {CSSProperties, ReactNode} from 'react';
import {Img} from 'remotion';
import {ArrowUpRight} from './icons';
import {accentButtonShadow, sans, u, type Palette} from './tokens';

// Botón primario: píldora teal con borde sólido que simula una tecla (DESIGN.md, button-primary).
// press: 0 reposo, 1 hundido. scale agranda el botón sin salirse de la escala del sistema.
export const PillButton = ({palette, label, press = 0, scale = 1, arrow = false}: {palette: Palette; label: string; press?: number; scale?: number; arrow?: boolean}) => (
  <div
    style={{
      ...sans(u(14.5) * scale, 500, '-0.005em', 1),
      display: 'inline-flex',
      alignItems: 'center',
      gap: u(8) * scale,
      height: u(46) * scale,
      padding: `0 ${u(24) * scale}px`,
      borderRadius: 999,
      background: palette.primary,
      color: palette.onPrimary,
      boxShadow: accentButtonShadow(palette, press),
      transform: `translateY(${u(3) * press}px)`
    }}
  >
    {label}
    {arrow && <ArrowUpRight size={u(14.5) * scale} />}
  </div>
);

export const Chip = ({palette, label, style}: {palette: Palette; label: string; style?: CSSProperties}) => (
  <div
    style={{
      ...sans(u(14), 500, '-0.005em', 1),
      display: 'inline-flex',
      alignItems: 'center',
      height: u(32),
      padding: `0 ${u(14)}px`,
      borderRadius: 999,
      background: palette.fill,
      color: palette.ink,
      border: `1px solid ${palette.line}`,
      ...style
    }}
  >
    {label}
  </div>
);

export const IconTile = ({palette, children}: {palette: Palette; children: ReactNode}) => (
  <div
    style={{
      flex: 'none',
      width: u(44),
      height: u(44),
      borderRadius: u(14),
      display: 'grid',
      placeItems: 'center',
      background: palette.accentSoft,
      color: palette.primary
    }}
  >
    {children}
  </div>
);

export const Portrait = ({src, size, palette}: {src: string; size: number; palette: Palette}) => (
  <Img
    src={src}
    style={{
      display: 'block',
      width: size,
      height: size,
      borderRadius: '50%',
      objectFit: 'cover',
      objectPosition: 'center 28%',
      border: `2px solid ${palette.lineStrong}`,
      boxShadow: palette.shadowSm,
      boxSizing: 'border-box'
    }}
  />
);
