import {AbsoluteFill, useVideoConfig, type CalculateMetadataFunction} from 'remotion';
import {Dock} from './Dock';
import {useEudoxusFonts} from './fonts';
import {Scene, scenePlan} from './scene';
import {ClosingScene} from './scenes/ClosingScene';
import {DetailScene} from './scenes/DetailScene';
import {IdentityScene} from './scenes/IdentityScene';
import {ProjectsScene} from './scenes/ProjectsScene';
import {ValueScene} from './scenes/ValueScene';
import {PROMO_FPS, type PortfolioPromoProps} from './schema';
import {palettes} from './tokens';

// La duración sale de las props: las 5 escenas y su coreografía se reescalan a durationInSeconds.
export const calculatePortfolioPromoMetadata: CalculateMetadataFunction<PortfolioPromoProps> = ({props}) => ({
  durationInFrames: Math.round(props.durationInSeconds * PROMO_FPS)
});

export const PortfolioPromo = (props: PortfolioPromoProps) => {
  useEudoxusFonts();
  const {fps, durationInFrames} = useVideoConfig();
  const palette = palettes[props.theme];
  const plan = scenePlan(durationInFrames, fps);
  const [identity, value, projects, detail, closing] = plan as [(typeof plan)[number], (typeof plan)[number], (typeof plan)[number], (typeof plan)[number], (typeof plan)[number]];

  return (
    <AbsoluteFill style={{background: palette.canvas, overflow: 'hidden'}}>
      <AbsoluteFill style={{background: `radial-gradient(ellipse 1300px 560px at 50% -120px, ${palette.glow}, transparent 70%)`}} />
      <Scene plan={identity} first>
        <IdentityScene props={props} palette={palette} />
      </Scene>
      <Scene plan={value}>
        <ValueScene props={props} palette={palette} />
      </Scene>
      <Scene plan={projects}>
        <ProjectsScene props={props} palette={palette} />
      </Scene>
      <Scene plan={detail}>
        <DetailScene palette={palette} />
      </Scene>
      <Scene plan={closing} last>
        <ClosingScene props={props} palette={palette} />
      </Scene>
      <Dock palette={palette} plan={plan} />
    </AbsoluteFill>
  );
};
