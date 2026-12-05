import {Easing, interpolate, spring} from 'remotion';

// Spring amortiguado: sin rebote, para el registro sereno del sistema.
export const soft = (frame: number, fps: number, delay = 0) =>
  spring({frame: frame - delay, fps, config: {damping: 30, stiffness: 120, mass: 1}});

export const easeCard = Easing.bezier(0.22, 1, 0.36, 1);
export const easeOut = Easing.bezier(0.2, 0.8, 0.2, 1);

export const range = (frame: number, from: number, to: number, a = 0, b = 1, easing = easeOut) =>
  interpolate(frame, [from, to], [a, b], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing});

// Entrada estándar: aparece y sube unos px.
export const reveal = (frame: number, fps: number, delay: number, distance = 24) => {
  const p = soft(frame, fps, delay);
  return {opacity: Math.min(1, p * 1.4), transform: `translateY(${(1 - p) * distance}px)`} as const;
};
