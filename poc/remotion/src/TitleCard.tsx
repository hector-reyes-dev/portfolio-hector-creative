import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  type CalculateMetadataFunction
} from 'remotion';
import {FPS, type TitleCardProps} from './schema';

// La duración sale de las props: cambiar `durationInSeconds` cambia el video sin tocar este código.
export const calculateTitleCardMetadata: CalculateMetadataFunction<TitleCardProps> = ({props}) => ({
  durationInFrames: Math.round(props.durationInSeconds * FPS)
});

export const TitleCard = ({title, subtitle, backgroundColor, textColor, accentColor}: TitleCardProps) => {
  const frame = useCurrentFrame();
  const {fps, durationInFrames} = useVideoConfig();

  const titleIn = spring({frame, fps, config: {damping: 200}});
  const subtitleIn = spring({frame: frame - 10, fps, config: {damping: 200}});
  const barIn = spring({frame: frame - 5, fps, config: {damping: 200}});
  const fadeOut = interpolate(frame, [durationInFrames - fps / 2, durationInFrames], [1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor,
        color: textColor,
        fontFamily: 'system-ui, sans-serif',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: fadeOut
      }}
    >
      <h1
        style={{
          fontSize: 88,
          margin: 0,
          textAlign: 'center',
          opacity: titleIn,
          transform: `translateY(${(1 - titleIn) * 40}px)`
        }}
      >
        {title}
      </h1>
      <div style={{height: 8, width: 320 * barIn, backgroundColor: accentColor, margin: '32px 0'}} />
      <p style={{fontSize: 40, margin: 0, textAlign: 'center', opacity: subtitleIn}}>{subtitle}</p>
    </AbsoluteFill>
  );
};
