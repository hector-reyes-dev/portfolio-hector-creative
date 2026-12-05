import type {CSSProperties} from 'react';
import type {PortfolioPromoProps} from './schema';

// Los tokens de DESIGN.md están en px de CSS para un viewport web. U los escala a 1080p
// (el layout conserva proporciones; no se inventan radios ni colores).
export const U = 1.75;
export const u = (n: number) => n * U;

export type Theme = PortfolioPromoProps['theme'];

export const FONT_SANS = '"Eudoxus Sans", system-ui, sans-serif';
export const FONT_SERIF = '"Iowan Old Style", Georgia, serif';

export type Palette = {
  canvas: string;
  elevated: string;
  fill: string;
  ink: string;
  muted: string;
  body: string;
  border: string;
  primary: string;
  primaryHover: string;
  onPrimary: string;
  accentSoft: string;
  glow: string;
  glassWindow: string;
  glassHead: string;
  line: string;
  lineStrong: string;
  shadowSm: string;
  shadowCard: string;
  shadowWindow: string;
  shadowDock: string;
  btnEdge: string; // sombra sólida del botón primario (pressed)
  btnGlow: string; // r, g, b del halo del botón primario
  btnGlowAlpha: number;
  switchTrack: string;
  switchKnob: string;
  switchKnobShadow: string;
};

const light: Palette = {
  canvas: '#F9F9F9',
  elevated: '#FFFFFF',
  fill: '#F4F4F5',
  ink: '#202020',
  muted: '#646464',
  body: '#4F4F4F',
  border: '#EAEBEE',
  primary: '#00747F',
  primaryHover: '#006873',
  onPrimary: '#FFFFFF',
  accentSoft: '#E6F3F4',
  glow: 'rgba(14, 116, 144, 0.12)',
  glassWindow: 'rgba(255, 255, 255, 0.72)',
  glassHead: 'rgba(255, 255, 255, 0.5)',
  line: 'rgba(32, 32, 32, 0.08)',
  lineStrong: 'rgba(32, 32, 32, 0.16)',
  shadowSm: '0 2px 4px rgba(32, 32, 32, 0.06)',
  shadowCard: '0 0 0 7px rgba(82, 88, 112, 0.03), 0 7px 21px 0 rgba(82, 88, 112, 0.02)',
  shadowWindow: '0 42px 112px rgba(32, 32, 32, 0.16), 0 3px 14px rgba(32, 32, 32, 0.06)',
  shadowDock: '0 21px 56px rgba(32, 32, 32, 0.1), 0 2px 0 rgba(255, 255, 255, 0.8) inset',
  btnEdge: '#00535b',
  btnGlow: '0, 116, 127',
  btnGlowAlpha: 0.2,
  switchTrack: '#8a8a8e',
  switchKnob: '#ffffff',
  switchKnobShadow: '0 2px 5px rgba(32, 32, 32, 0.25)'
};

const dark: Palette = {
  canvas: '#050B1A',
  elevated: '#0F172A',
  fill: '#1E293B',
  ink: '#E2E8F0',
  muted: '#94A3B8',
  body: '#CBD5E1',
  border: '#334155',
  primary: '#22D3EE',
  primaryHover: '#67E8F9',
  onPrimary: '#020617',
  accentSoft: '#12333F',
  glow: 'rgba(34, 211, 238, 0.1)',
  glassWindow: 'rgba(15, 23, 42, 0.82)',
  glassHead: 'rgba(30, 41, 59, 0.6)',
  line: 'rgba(226, 232, 240, 0.14)',
  lineStrong: 'rgba(226, 232, 240, 0.26)',
  shadowSm: '0 2px 4px rgba(2, 6, 23, 0.6)',
  shadowCard: '0 0 0 7px rgba(2, 6, 23, 0.5), 0 7px 21px 0 rgba(2, 6, 23, 0.5)',
  shadowWindow: '0 42px 112px rgba(2, 6, 23, 0.7), 0 3px 14px rgba(2, 6, 23, 0.5)',
  shadowDock: '0 21px 56px rgba(2, 6, 23, 0.6), 0 2px 0 rgba(226, 232, 240, 0.06) inset',
  btnEdge: '#0891b2',
  btnGlow: '34, 211, 238',
  btnGlowAlpha: 0.25,
  switchTrack: '#6b7c93',
  switchKnob: '#020617',
  switchKnobShadow: '0 2px 5px rgba(2, 6, 23, 0.7)'
};

export const palettes: Record<Theme, Palette> = {light, dark};

// Sombra del botón primario: press 0 = reposo (borde sólido de 3px), 1 = hundido (colapsa).
export const accentButtonShadow = (p: Palette, press: number) =>
  `0 ${u(3) * (1 - press)}px 0 ${p.btnEdge}, 0 ${u(8) - u(6) * press}px ${u(16) - u(10) * press}px rgba(${p.btnGlow}, ${p.btnGlowAlpha * (1 - press * 0.2)})`;

// Degradados de marca de src/styles/components/cards.css (no cambian con el tema).
export const projectGradients: Record<string, string> = {
  ikni: 'linear-gradient(135deg, #5ca4ec 0%, #a9c9f2 44%, #9d8ee8 100%)',
  'acabados-integrales': 'linear-gradient(135deg, #ef9f83 0%, #f2c96a 52%, #e889b0 100%)',
  blog: 'linear-gradient(135deg, #2d3035 0%, #8f9ba8 50%, #d8e2eb 100%)',
  'food-mood': 'linear-gradient(135deg, #e997ca 0%, #f0b3dc 52%, #f2d49a 100%)',
  ofera: 'linear-gradient(135deg, #6763c2 0%, #a49cd9 52%, #f2b05f 100%)',
  'pin-estelar': 'linear-gradient(135deg, #1c355f 0%, #719dd4 52%, #d6d6f0 100%)',
  terapify: 'linear-gradient(135deg, #2bb3c2 0%, #68d0ba 52%, #399947 100%)'
};

// Badges de experiencia de src/styles/portfolio/experience.css.
export const experienceTones = {
  chedraui: {background: '#f1f8ff', color: '#1e5b9b'},
  kavak: {background: '#151515', color: '#ffffff'}
} as const;

export const sans = (size: number, weight = 600, letterSpacing = '-0.02em', lineHeight = 1.15): CSSProperties => ({
  fontFamily: FONT_SANS,
  fontSize: size,
  fontWeight: weight,
  letterSpacing,
  lineHeight
});

export const serif = (size: number, italic = false, lineHeight = 1.5): CSSProperties => ({
  fontFamily: FONT_SERIF,
  fontSize: size,
  fontStyle: italic ? 'italic' : 'normal',
  fontWeight: 400,
  lineHeight
});
