import {interpolate, interpolateColors, useCurrentFrame, useVideoConfig} from 'remotion';
import {DOCK_PATHS, Svg} from './icons';
import {easeCard, reveal} from './motion';
import type {ScenePlan} from './scene';
import {sans, u, type Palette} from './tokens';

const LABELS = ['Acerca de mí', 'Servicios', 'Proyectos', 'Detalle', 'Contacto'] as const;
const ITEM_W = 214;
const PAD = 12;
const HEIGHT = 84;

// Dock flotante de vidrio: el estado activo sigue la escena (indicador deslizante).
export const Dock = ({palette, plan}: {palette: Palette; plan: ScenePlan[]}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const inputs = [0];
  const outputs = [0];
  plan.forEach((scene, index) => {
    if (index === 0) return;
    const start = scene.from + Math.round(scene.fade / 2);
    inputs.push(start, start + Math.max(2, Math.round(0.5 * fps * scene.k)));
    outputs.push(index - 1, index);
  });
  const position = interpolate(frame, inputs, outputs, {easing: easeCard, extrapolateRight: 'clamp'});

  return (
    <div
      style={{
        position: 'absolute',
        left: '50%',
        bottom: 34,
        width: ITEM_W * LABELS.length + PAD * 2,
        height: HEIGHT,
        marginLeft: -(ITEM_W * LABELS.length + PAD * 2) / 2,
        borderRadius: 999,
        background: palette.glassWindow,
        backdropFilter: 'blur(24px) saturate(1.6)',
        border: `1px solid ${palette.line}`,
        boxShadow: palette.shadowDock,
        ...reveal(frame, fps, 6, 30)
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: PAD,
          left: PAD + position * ITEM_W,
          width: ITEM_W,
          height: HEIGHT - PAD * 2 - 2,
          borderRadius: 999,
          background: palette.accentSoft
        }}
      />
      {LABELS.map((label, index) => {
        const color = interpolateColors(Math.max(0, 1 - Math.abs(position - index)), [0, 1], [palette.muted, palette.primary]);
        return (
          <div
            key={label}
            style={{
              position: 'absolute',
              top: PAD,
              left: PAD + index * ITEM_W,
              width: ITEM_W,
              height: HEIGHT - PAD * 2 - 2,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: u(8),
              color,
              ...sans(u(13), 600, '-0.005em', 1)
            }}
          >
            <Svg size={u(13)}>
              <path d={DOCK_PATHS[index] ?? ''} />
            </Svg>
            {label}
          </div>
        );
      })}
    </div>
  );
};
