import {useVideoConfig} from 'remotion';
import {reveal} from '../motion';
import {ProjectThumb} from '../ProjectThumbs';
import {SceneArea, useSceneFrame} from '../scene';
import type {PortfolioPromoProps} from '../schema';
import {projectGradients, sans, serif, u, type Palette} from '../tokens';
import {Chip} from '../ui';

const METHOD = ['Problema', 'Restricciones', 'Descartes', 'Decisión', 'Resultado'] as const;

export const ProjectsScene = ({props, palette}: {props: PortfolioPromoProps; palette: Palette}) => {
  const frame = useSceneFrame();
  const {fps} = useVideoConfig();

  return (
    <SceneArea>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
        <div style={{...sans(u(12.5), 600, '0.04em', 1), color: palette.muted, ...reveal(frame, fps, 0, 14)}}>01 — CASOS DOCUMENTADOS</div>
        <h2 style={{...sans(76, 600, '-0.03em', 1.1), margin: '18px 0 0', color: palette.ink, ...reveal(frame, fps, 6, 22)}}>Proyectos con criterio documentado.</h2>

        <div style={{display: 'flex', gap: 36, marginTop: 44}}>
          {props.projects.map((project, i) => {
            const local = frame - (18 + i * 9);
            return (
              <div
                key={project.num + project.title}
                style={{
                  width: 540,
                  borderRadius: u(32),
                  overflow: 'hidden',
                  background: palette.elevated,
                  border: `1px solid ${palette.border}`,
                  boxShadow: palette.shadowCard,
                  ...reveal(frame, fps, 18 + i * 9, 36)
                }}
              >
                <div style={{position: 'relative', aspectRatio: '1.65 / 1', borderRadius: u(32), overflow: 'hidden', background: projectGradients[project.slug]}}>
                  <ProjectThumb slug={project.slug} frame={local} />
                </div>
                <div style={{padding: `${u(18)}px ${u(20)}px ${u(14)}px`}}>
                  <div style={{...sans(u(12.5), 600, '0.04em', 1), color: palette.primary}}>{project.num}</div>
                  <div style={{...serif(u(18), true, 1.25), letterSpacing: '-0.01em', color: palette.ink, marginTop: 8, minHeight: u(18) * 1.25 * 2}}>{project.title}</div>
                  <div style={{display: 'flex', gap: 10, marginTop: 14}}>
                    {project.tags.map((tag) => (
                      <Chip key={tag} palette={palette} label={tag} style={{height: u(26), fontSize: u(12.5)}} />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div style={{display: 'flex', gap: 14, marginTop: 40}}>
          {METHOD.map((label, i) => (
            <div key={label} style={reveal(frame, fps, 64 + i * 6, 14)}>
              <Chip palette={palette} label={label} />
            </div>
          ))}
        </div>
      </div>
    </SceneArea>
  );
};
