import {createContext, useContext, type ReactNode} from 'react';
import {Sequence, interpolate, useCurrentFrame} from 'remotion';
import {easeOut} from './motion';

// Ventanas de cada escena en segundos de la pieza de referencia (18 s). Se solapan.
export const REFERENCE_SECONDS = 18;
export const SCENE_SECONDS = [
  [0, 4],
  [3.7, 7.5],
  [7.2, 11.8],
  [11.5, 14.5],
  [14.2, 18]
] as const;

export type ScenePlan = {from: number; to: number; fade: number; k: number};

// k reescala las ventanas (y la coreografía interna) cuando durationInSeconds != 18.
export const scenePlan = (durationInFrames: number, fps: number): ScenePlan[] => {
  const k = durationInFrames / (REFERENCE_SECONDS * fps);
  return SCENE_SECONDS.map(([from, to], i) => ({
    from: Math.round(from * fps * k),
    to: i === SCENE_SECONDS.length - 1 ? durationInFrames : Math.round(to * fps * k),
    fade: Math.max(1, Math.round(0.3 * fps * k)),
    k
  }));
};

const SceneFrameContext = createContext(0);

// Frame local de la escena en tiempo de referencia (independiente de durationInSeconds).
export const useSceneFrame = () => useContext(SceneFrameContext);

const SceneBody = ({plan, first, last, children}: {plan: ScenePlan; first: boolean; last: boolean; children: ReactNode}) => {
  const frame = useCurrentFrame();
  const length = plan.to - plan.from;
  const fadeIn = first ? 1 : interpolate(frame, [0, plan.fade], [0, 1], {extrapolateRight: 'clamp', easing: easeOut});
  const fadeOut = last ? 1 : interpolate(frame, [length - plan.fade, length], [1, 0], {extrapolateLeft: 'clamp'});
  return (
    <SceneFrameContext.Provider value={frame / plan.k}>
      <div style={{position: 'absolute', inset: 0, opacity: fadeIn * fadeOut, transform: `translateY(${(1 - fadeIn) * 14}px)`}}>
        {children}
      </div>
    </SceneFrameContext.Provider>
  );
};

export const Scene = ({plan, first = false, last = false, children}: {plan: ScenePlan; first?: boolean; last?: boolean; children: ReactNode}) => (
  <Sequence from={plan.from} durationInFrames={plan.to - plan.from}>
    <SceneBody plan={plan} first={first} last={last}>
      {children}
    </SceneBody>
  </Sequence>
);

// Zona útil de una escena: todo el cuadro menos el espacio que reserva el dock.
export const DOCK_SPACE = 150;
export const SceneArea = ({children}: {children: ReactNode}) => (
  <div style={{position: 'absolute', inset: `0 0 ${DOCK_SPACE}px 0`, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
    {children}
  </div>
);
