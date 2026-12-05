import {range} from './motion';

// Miniaturas geométricas sobre el degradado de marca (no existen las imágenes reales en main).
// p: progreso de entrada 0..1. Medidas pensadas para una media de ~540x327.
const glass = 'rgba(255, 255, 255, 0.88)';
const glassSoft = 'rgba(255, 255, 255, 0.55)';

const Bar = ({w, h = 14, color = 'rgba(32, 32, 32, 0.16)'}: {w: number; h?: number; color?: string}) => (
  <span style={{display: 'block', width: w, height: h, borderRadius: h, background: color}} />
);

const IkniThumb = ({frame}: {frame: number}) => (
  <>
    <div style={{position: 'absolute', left: 70, top: 44, width: 270, height: 240, borderRadius: 34, background: glass, boxShadow: '0 20px 40px rgba(40, 60, 120, 0.18)', padding: '30px 28px', display: 'grid', gap: 22, alignContent: 'start'}}>
      {[0, 1, 2].map((i) => {
        const p = range(frame, 14 + i * 8, 34 + i * 8);
        const checked = i !== 1;
        return (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 16, opacity: p, transform: `translateX(${(1 - p) * 24}px)`}}>
            <span style={{width: 34, height: 34, borderRadius: '50%', border: '3px solid #5ca4ec', background: checked ? '#5ca4ec' : 'transparent', display: 'grid', placeItems: 'center'}}>
              {checked && <span style={{width: 12, height: 7, borderLeft: '3px solid #fff', borderBottom: '3px solid #fff', transform: 'rotate(-45deg) translate(1px,-1px)'}} />}
            </span>
            <Bar w={140 - i * 22} />
          </div>
        );
      })}
    </div>
    {[0, 1].map((i) => {
      const p = range(frame, 30 + i * 8, 52 + i * 8);
      return (
        <span key={i} style={{position: 'absolute', left: 340 + i * 56, top: 96 + i * 70, width: 92, height: 92, borderRadius: '50%', background: i === 0 ? '#9d8ee8' : glass, border: '4px solid rgba(255,255,255,0.9)', opacity: p, transform: `scale(${0.7 + 0.3 * p})`}} />
      );
    })}
  </>
);

const FoodThumb = ({frame}: {frame: number}) => (
  <>
    {[0, 1].map((i) => {
      const p = range(frame, 12 + i * 10, 40 + i * 10);
      return (
        <span key={i} style={{position: 'absolute', left: 90 + i * 150, top: 28 + i * 40, width: 190, height: 190, borderRadius: '50%', background: glass, boxShadow: '0 18px 36px rgba(160, 60, 120, 0.2)', display: 'grid', placeItems: 'center', opacity: p, transform: `scale(${0.8 + 0.2 * p})`}}>
          <span style={{width: 118, height: 118, borderRadius: '50%', background: i === 0 ? '#e997ca' : '#f2d49a', opacity: 0.8}} />
        </span>
      );
    })}
    <div style={{position: 'absolute', left: 90, right: 90, bottom: 34, display: 'flex', gap: 14}}>
      {[110, 80, 96].map((w, i) => {
        const p = range(frame, 34 + i * 6, 52 + i * 6);
        return <span key={i} style={{width: w, height: 38, borderRadius: 38, background: glassSoft, opacity: p, transform: `translateY(${(1 - p) * 14}px)`}} />;
      })}
    </div>
  </>
);

const TerapifyThumb = ({frame}: {frame: number}) => {
  const ring = range(frame, 18, 58, 0, 0.72);
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  return (
    <>
      <div style={{position: 'absolute', left: 60, top: 40, width: 250, height: 246, borderRadius: 30, background: glass, boxShadow: '0 20px 40px rgba(20, 90, 100, 0.2)', padding: '34px 30px', display: 'flex', alignItems: 'flex-end', gap: 18}}>
        {[0.42, 0.7, 0.52, 0.92, 0.62].map((h, i) => (
          <span key={i} style={{flex: 1, height: 170 * h * range(frame, 12 + i * 5, 40 + i * 5), borderRadius: 10, background: i === 3 ? '#2bb3c2' : 'rgba(43, 179, 194, 0.4)'}} />
        ))}
      </div>
      <div style={{position: 'absolute', left: 336, top: 60, width: 150, height: 150, borderRadius: 30, background: glass, boxShadow: '0 20px 40px rgba(20, 90, 100, 0.2)', display: 'grid', placeItems: 'center'}}>
        <svg width="120" height="120" viewBox="0 0 120 120">
          <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(57, 153, 71, 0.18)" strokeWidth="14" />
          <circle cx="60" cy="60" r={radius} fill="none" stroke="#399947" strokeWidth="14" strokeLinecap="round" strokeDasharray={`${circumference * ring} ${circumference}`} transform="rotate(-90 60 60)" />
        </svg>
      </div>
      <div style={{position: 'absolute', left: 336, top: 228, display: 'grid', gridTemplateColumns: 'repeat(4, 28px)', gap: 12}}>
        {Array.from({length: 8}, (_, i) => (
          <span key={i} style={{width: 28, height: 28, borderRadius: 9, background: i === 5 ? '#fff' : glassSoft, opacity: range(frame, 36 + i * 2, 54 + i * 2)}} />
        ))}
      </div>
    </>
  );
};

const GenericThumb = ({frame}: {frame: number}) => (
  <div style={{position: 'absolute', left: 120, top: 50, width: 300, height: 220, borderRadius: 34, background: glass, opacity: range(frame, 12, 36), display: 'grid', placeItems: 'center'}}>
    <Bar w={160} h={18} />
  </div>
);

export const ProjectThumb = ({slug, frame}: {slug: string; frame: number}) => {
  if (slug === 'ikni') return <IkniThumb frame={frame} />;
  if (slug === 'food-mood') return <FoodThumb frame={frame} />;
  if (slug === 'terapify') return <TerapifyThumb frame={frame} />;
  return <GenericThumb frame={frame} />;
};
