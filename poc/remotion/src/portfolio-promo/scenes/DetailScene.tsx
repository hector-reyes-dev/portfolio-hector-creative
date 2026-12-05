import {interpolateColors, useVideoConfig} from 'remotion';
import {range, reveal, soft} from '../motion';
import {useSceneFrame} from '../scene';
import type {Palette} from '../tokens';
import {sans, serif, u} from '../tokens';
import {PillButton} from '../ui';

// Escenario fijo 1920x930 (zona sobre el dock): las coordenadas del cursor son absolutas.
const CARD_W = 780;
const CARD_H = 480;
const CARD_TOP = 225;
const CONTROL_REL = 345; // centro vertical de los controles dentro de cada tarjeta
const CARD_LEFT = [160, 980] as const;
const CONTROL_Y = CARD_TOP + CONTROL_REL;
const SWITCH_AT = {x: CARD_LEFT[0] + CARD_W / 2, y: CONTROL_Y};
const BUTTON_AT = {x: CARD_LEFT[1] + CARD_W / 2, y: CONTROL_Y};

const Card = ({palette, left, index, title, text, delay, children}: {palette: Palette; left: number; index: string; title: string; text: string; delay: number; children: React.ReactNode}) => {
  const frame = useSceneFrame();
  const {fps} = useVideoConfig();
  return (
    <div
      style={{
        position: 'absolute',
        left,
        top: CARD_TOP,
        width: CARD_W,
        height: CARD_H,
        boxSizing: 'border-box',
        padding: '46px 52px',
        borderRadius: u(32),
        background: palette.elevated,
        border: `1px solid ${palette.border}`,
        boxShadow: palette.shadowCard,
        ...reveal(frame, fps, delay, 30)
      }}
    >
      <div style={{...sans(u(12.5), 600, '0.04em', 1), color: palette.primary}}>{index}</div>
      <div style={{...sans(52, 600, '-0.03em', 1.1), color: palette.ink, marginTop: 14, height: 64}}>{title}</div>
      <div style={{...serif(26, false, 1.45), color: palette.body, marginTop: 10}}>{text}</div>
      {children}
    </div>
  );
};

const Switch = ({palette, on}: {palette: Palette; on: number}) => (
  <div
    style={{
      position: 'absolute',
      left: CARD_W / 2 - 95,
      top: CONTROL_REL - 52,
      width: 190,
      height: 104,
      borderRadius: 999,
      background: interpolateColors(on, [0, 1], [palette.switchTrack, palette.primary])
    }}
  >
    <div style={{position: 'absolute', top: 10, left: 10 + on * 86, width: 84, height: 84, borderRadius: '50%', background: palette.switchKnob, boxShadow: palette.switchKnobShadow}} />
  </div>
);

const Cursor = ({palette, x, y, scale, opacity}: {palette: Palette; x: number; y: number; scale: number; opacity: number}) => (
  <svg
    width="46"
    height="46"
    viewBox="0 0 34 34"
    style={{position: 'absolute', left: 0, top: 0, opacity, transform: `translate(${x - 5}px, ${y - 3}px) scale(${scale})`, transformOrigin: '5px 3px', filter: 'drop-shadow(0 3px 5px rgba(0,0,0,0.3))'}}
  >
    <path d="M5 3v26l7-7 5 11 5-2-5-11h10z" fill={palette.ink} stroke={palette.elevated} strokeWidth="2" strokeLinejoin="round" />
  </svg>
);

export const DetailScene = ({palette}: {palette: Palette}) => {
  const frame = useSceneFrame();
  const {fps} = useVideoConfig();

  // Coreografía en frames de referencia: mover al switch, clic, mover al botón, presionar, soltar.
  const toSwitch = range(frame, 10, 28);
  const toButton = range(frame, 42, 60);
  const x = frame < 40 ? 1020 + (SWITCH_AT.x - 1020) * toSwitch : SWITCH_AT.x + (BUTTON_AT.x - SWITCH_AT.x) * toButton;
  const y = frame < 40 ? 860 + (SWITCH_AT.y - 860) * toSwitch : SWITCH_AT.y + (BUTTON_AT.y - SWITCH_AT.y) * toButton;
  const clickSwitch = range(frame, 29, 33) - range(frame, 33, 38);
  const clickButton = range(frame, 62, 66) - range(frame, 66, 72);
  const click = Math.max(clickSwitch, clickButton);
  const on = soft(frame, fps, 32);
  const press = range(frame, 62, 66) * (1 - soft(frame, fps, 68));
  const ripple = range(frame, 29, 48);
  const ripple2 = range(frame, 62, 80);

  return (
    <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 930}}>
      <Card palette={palette} left={CARD_LEFT[0]} index="01" title="Detalle y rendimiento." text="Me importan el detalle y el rendimiento." delay={0}>
        <Switch palette={palette} on={on} />
        <div style={{position: 'absolute', left: 0, width: '100%', top: CONTROL_REL + 76, height: 30, textAlign: 'center', ...sans(24, 500, '0', 1.2), color: palette.muted}}>
          <span style={{opacity: 1 - on, position: 'absolute', left: 0, right: 0}}>Desactivado</span>
          <span style={{opacity: on, color: palette.ink, position: 'absolute', left: 0, right: 0}}>Activo</span>
        </div>
      </Card>
      <Card palette={palette} left={CARD_LEFT[1]} index="02" title="Que se sienta bien al usarla." text="No solo al mirarla." delay={8}>
        <div style={{position: 'absolute', left: 0, width: '100%', top: CONTROL_REL - 44, display: 'flex', justifyContent: 'center'}}>
          <PillButton palette={palette} label="Así se siente" press={press} scale={1.1} />
        </div>
      </Card>

      {[
        {at: SWITCH_AT, r: ripple},
        {at: BUTTON_AT, r: ripple2}
      ].map(({at, r}, i) => (
        <span
          key={i}
          style={{position: 'absolute', left: at.x - 60, top: at.y - 60, width: 120, height: 120, borderRadius: '50%', border: `3px solid ${palette.ink}`, opacity: r > 0 && r < 1 ? 0.3 * (1 - r) : 0, transform: `scale(${0.3 + 0.9 * r})`}}
        />
      ))}
      <Cursor palette={palette} x={x} y={y} scale={1 - 0.14 * click} opacity={range(frame, 6, 14)} />
    </div>
  );
};
