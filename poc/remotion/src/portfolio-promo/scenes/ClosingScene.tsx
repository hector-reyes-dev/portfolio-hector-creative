import {Img, staticFile, useVideoConfig} from 'remotion';
import {range, reveal, soft} from '../motion';
import {useSceneFrame} from '../scene';
import type {PortfolioPromoProps} from '../schema';
import {sans, serif, u, type Palette} from '../tokens';
import {Portrait, PillButton} from '../ui';

const MASK = 'linear-gradient(90deg, transparent 0%, #000 12%, #000 88%, transparent 100%)';

export const ClosingScene = ({props, palette}: {props: PortfolioPromoProps; palette: Palette}) => {
  const frame = useSceneFrame();
  const {fps} = useVideoConfig();
  const art = soft(frame, fps, 4);
  const file = props.theme === 'dark' ? 'assets/footer_image_dark.png' : 'assets/footer_image_light.png';

  return (
    <div style={{position: 'absolute', inset: 0}}>
      <Img
        src={staticFile(file)}
        style={{position: 'absolute', left: 0, top: 50, width: 1920, height: 1080, opacity: Math.min(1, art * 1.4), transform: `translateY(${(1 - art) * 70}px)`, WebkitMaskImage: MASK, maskImage: MASK}}
      />
      <div style={{position: 'absolute', left: 0, top: 0, width: 1920, height: 680, background: `linear-gradient(to bottom, ${palette.canvas} 0%, ${palette.canvas} 55%, transparent 100%)`}} />

      <div style={{position: 'absolute', left: 0, top: 64, width: 1920, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}}>
        <div style={reveal(frame, fps, 10, 18)}>
          <Portrait src={staticFile('assets/branding/hector-reyes.png')} size={96} palette={palette} />
        </div>
        <h2 style={{...sans(82, 600, '-0.03em', 1.08), margin: '26px 0 0', maxWidth: 1180, textWrap: 'balance', color: palette.ink, ...reveal(frame, fps, 18, 24)}}>{props.ctaHeadline}</h2>
        <p style={{...serif(u(17), false, 1.45), margin: '20px 0 0', maxWidth: 1000, color: palette.body, ...reveal(frame, fps, 30, 18)}}>{props.ctaSublabel}</p>
        <div style={{marginTop: 34, ...reveal(frame, fps, 42, 18)}}>
          <PillButton palette={palette} label={props.ctaLabel} scale={1.3} arrow press={range(frame, 90, 96) * (1 - range(frame, 96, 104))} />
        </div>
      </div>
    </div>
  );
};
