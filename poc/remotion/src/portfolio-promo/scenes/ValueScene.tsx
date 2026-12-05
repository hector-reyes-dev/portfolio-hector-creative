import {useVideoConfig} from 'remotion';
import {ServiceIcon} from '../icons';
import {reveal, soft} from '../motion';
import {SceneArea, useSceneFrame} from '../scene';
import type {PortfolioPromoProps} from '../schema';
import {experienceTones, sans, serif, u, type Palette} from '../tokens';
import {IconTile} from '../ui';

const Dots = ({palette}: {palette: Palette}) => (
  <div style={{display: 'flex', gap: 10}}>
    {[0, 1, 2].map((i) => (
      <span key={i} style={{width: 15, height: 15, borderRadius: '50%', background: palette.lineStrong}} />
    ))}
  </div>
);

export const ValueScene = ({props, palette}: {props: PortfolioPromoProps; palette: Palette}) => {
  const frame = useSceneFrame();
  const {fps} = useVideoConfig();
  const enter = soft(frame, fps, 0);

  return (
    <SceneArea>
      <div
        style={{
          width: 1560,
          borderRadius: u(20),
          overflow: 'hidden',
          background: palette.glassWindow,
          backdropFilter: 'blur(24px) saturate(1.6)',
          border: `1px solid ${palette.line}`,
          boxShadow: palette.shadowWindow,
          opacity: Math.min(1, enter * 1.5),
          transform: `translateY(${(1 - enter) * 34}px) scale(${0.975 + 0.025 * enter})`
        }}
      >
        <div
          style={{
            position: 'relative',
            height: 66,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '0 32px',
            background: palette.glassHead,
            borderBottom: `1px solid ${palette.line}`,
            ...sans(22, 600, '-0.005em', 1),
            color: palette.muted
          }}
        >
          <div style={{position: 'absolute', left: 32}}>
            <Dots palette={palette} />
          </div>
          Trabaja conmigo
        </div>

        <div style={{padding: '52px 64px 56px'}}>
          <h2 style={{...sans(72, 600, '-0.03em', 1.1), margin: 0, color: palette.ink, ...reveal(frame, fps, 14, 22)}}>{props.headline}</h2>

          <div style={{display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: 80, marginTop: 36}}>
            <div>
              {props.services.map((service, i) => (
                <div
                  key={service.title}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: `${u(44)}px 1fr`,
                    gap: 28,
                    padding: '20px 0',
                    borderTop: i === 0 ? 'none' : `1px solid ${palette.line}`,
                    ...reveal(frame, fps, 30 + i * 10, 20)
                  }}
                >
                  <IconTile palette={palette}>
                    <ServiceIcon index={i} size={u(21)} />
                  </IconTile>
                  <div>
                    <div style={{...sans(30, 600, '-0.015em', 1.25), color: palette.ink}}>{service.title}</div>
                    <div style={{...serif(23, false, 1.45), color: palette.body, marginTop: 6}}>{service.description}</div>
                  </div>
                </div>
              ))}
            </div>

            <div>
              <div style={{...sans(21, 600, '0.04em', 1), color: palette.muted, textTransform: 'uppercase', paddingBottom: 18, ...reveal(frame, fps, 52, 14)}}>
                Experiencia
              </div>
              {props.experiences.map((experience, i) => {
                const tone = experienceTones[experience.tone];
                return (
                  <div
                    key={experience.company}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '1fr auto',
                      gap: 24,
                      alignItems: 'center',
                      padding: '24px 0',
                      borderTop: `1px solid ${palette.line}`,
                      ...reveal(frame, fps, 58 + i * 12, 18)
                    }}
                  >
                    <div>
                      <div style={{...sans(23, 400, '0', 1.35), color: palette.muted}}>{experience.period}</div>
                      <div style={{...sans(29, 600, '-0.015em', 1.25), color: palette.ink, marginTop: 6}}>{experience.role}</div>
                    </div>
                    <div
                      style={{
                        ...sans(28, 700, '-0.03em', 1),
                        padding: '18px 24px',
                        borderRadius: u(14),
                        border: `1px solid ${palette.line}`,
                        background: tone.background,
                        color: tone.color
                      }}
                    >
                      {experience.company}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </SceneArea>
  );
};
