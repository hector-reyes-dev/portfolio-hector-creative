import {useVideoConfig} from 'remotion';
import {range, reveal, soft} from '../motion';
import {SceneArea, useSceneFrame} from '../scene';
import type {PortfolioPromoProps} from '../schema';
import {sans, serif, u, type Palette} from '../tokens';
import {Portrait} from '../ui';
import {staticFile} from 'remotion';

type Tone = 'accentSoft' | 'fill' | 'elevated';
type Mark = 'primary' | 'ink';

// Subconjunto de la matriz de fichas de hero.css (superficie + marca por letra).
const TILES: ReadonlyArray<readonly [Tone, Mark, 0 | 1]> = [
  ['accentSoft', 'primary', 0],
  ['accentSoft', 'ink', 1],
  ['elevated', 'primary', 0],
  ['elevated', 'primary', 1],
  ['fill', 'ink', 0],
  ['fill', 'primary', 1],
  ['accentSoft', 'primary', 0],
  ['accentSoft', 'ink', 1],
  ['elevated', 'primary', 0],
  ['elevated', 'primary', 1],
  ['fill', 'ink', 0]
];

const Letter = ({char, index, palette}: {char: string; index: number; palette: Palette}) => {
  const frame = useSceneFrame();
  const {fps} = useVideoConfig();
  const [tone, mark, variant] = TILES[index % TILES.length] ?? TILES[0]!;
  const inAt = 10 + index * 2.4;
  const outAt = 44 + index * 2.4;
  const tileIn = soft(frame, fps, inAt);
  const tileOpacity = Math.min(1, tileIn * 1.6) * (1 - range(frame, outAt, outAt + 16));
  const glyph = range(frame, outAt + 2, outAt + 18);
  const markColor = mark === 'primary' ? palette.primary : palette.ink;

  return (
    <span style={{position: 'relative', display: 'inline-block'}}>
      <span style={{opacity: glyph}}>{char}</span>
      <span
        aria-hidden
        style={{
          position: 'absolute',
          inset: 0,
          overflow: 'hidden',
          borderRadius: u(8),
          background: palette[tone],
          border: `1px solid ${palette.line}`,
          opacity: tileOpacity,
          transform: `scale(${0.8 + 0.2 * tileIn})`
        }}
      >
        {variant === 0 ? (
          <span style={{position: 'absolute', top: '50%', left: '50%', width: '0.3em', height: '0.3em', borderRadius: '50%', background: markColor, transform: 'translate(-50%, -50%)'}} />
        ) : (
          <span style={{position: 'absolute', top: '50%', left: '50%', width: '150%', height: '0.18em', background: markColor, transform: 'translate(-50%, -50%) rotate(-45deg)'}} />
        )}
      </span>
    </span>
  );
};

export const IdentityScene = ({props, palette}: {props: PortfolioPromoProps; palette: Palette}) => {
  const frame = useSceneFrame();
  const {fps} = useVideoConfig();
  const portrait = soft(frame, fps, 0);
  let letterIndex = 0;

  return (
    <SceneArea>
      <div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center'}}>
        <div style={{opacity: Math.min(1, portrait * 1.5), transform: `scale(${0.86 + 0.14 * portrait})`, marginBottom: u(26)}}>
          <Portrait src={staticFile('assets/branding/hector-reyes.png')} size={u(120)} palette={palette} />
        </div>
        <h1 style={{...sans(u(88), 600, '-0.035em', 0.98), margin: 0, color: palette.ink, display: 'flex', gap: '0.26em'}}>
          {props.name.split(' ').map((word, w) => (
            <span key={`${word}-${w}`} style={{display: 'inline-flex'}}>
              {Array.from(word).map((char) => {
                const index = letterIndex++;
                return <Letter key={index} char={char} index={index} palette={palette} />;
              })}
            </span>
          ))}
        </h1>
        <p style={{...serif(u(18), false, 1.4), margin: `${u(14)}px 0 0`, color: palette.body, ...reveal(frame, fps, 70, 16)}}>{props.role}</p>
        <p style={{...serif(u(27), true, 1.3), letterSpacing: '-0.01em', margin: `${u(16)}px 0 0`, color: palette.ink, ...reveal(frame, fps, 82, 16)}}>{props.tagline}</p>
      </div>
    </SceneArea>
  );
};
