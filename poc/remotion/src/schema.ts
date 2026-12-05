import {zColor} from '@remotion/zod-types';
import {z} from 'zod';

// Supuesto de la POC: Héctor no definió resolución, fps ni duración. Ver README.
export const FPS = 30;
export const WIDTH = 1280;
export const HEIGHT = 720;

export const titleCardSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string(),
  backgroundColor: zColor(),
  textColor: zColor(),
  accentColor: zColor(),
  durationInSeconds: z.number().min(1).max(60)
});

export type TitleCardProps = z.infer<typeof titleCardSchema>;

export const defaultTitleCardProps: TitleCardProps = {
  title: 'Título de ejemplo',
  subtitle: 'Subtítulo de ejemplo',
  backgroundColor: '#0f172a',
  textColor: '#f8fafc',
  accentColor: '#38bdf8',
  durationInSeconds: 5
};
