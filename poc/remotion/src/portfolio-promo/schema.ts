import {z} from 'zod';

// Formato de la pieza (1080p Full HD, 16:9). Ver README, sección de supuestos.
export const PROMO_FPS = 30;
export const PROMO_WIDTH = 1920;
export const PROMO_HEIGHT = 1080;
export const PROMO_DEFAULT_SECONDS = 18;

// Slugs con degradado de marca real en src/styles/components/cards.css.
export const PROJECT_SLUGS = [
  'ikni',
  'acabados-integrales',
  'blog',
  'food-mood',
  'ofera',
  'pin-estelar',
  'terapify'
] as const;

const text = z.string().min(1);

export const portfolioPromoSchema = z.object({
  theme: z.enum(['light', 'dark']),
  name: text,
  role: text,
  tagline: text,
  headline: text,
  services: z.array(z.object({title: text, description: text})).min(1).max(3),
  experiences: z
    .array(z.object({period: text, role: text, company: text, tone: z.enum(['kavak', 'chedraui'])}))
    .min(1)
    .max(2),
  projects: z
    .array(z.object({num: text, title: text, tags: z.array(text).max(3), slug: z.enum(PROJECT_SLUGS)}))
    .min(1)
    .max(3),
  ctaHeadline: text,
  ctaLabel: text,
  ctaSublabel: text,
  durationInSeconds: z.number().min(10).max(30)
});

export type PortfolioPromoProps = z.infer<typeof portfolioPromoSchema>;

// Copy real del sitio (src/lib/core/site-content.ts).
export const defaultPortfolioPromoProps: PortfolioPromoProps = {
  theme: 'light',
  name: 'Héctor Reyes',
  role: 'Ingeniero de Producto',
  tagline: 'Del primer wireframe al lanzamiento.',
  headline: 'Diseño y código en una sola persona.',
  services: [
    {
      title: 'Diseño de interfaz, UI kits y sistemas de diseño',
      description: 'Interfaces, UI kits y sistemas de diseño que mantienen la coherencia visual de tu producto.'
    },
    {
      title: 'Desarrollo de aplicaciones web',
      description: 'Aplicaciones web claras, rápidas y adaptadas a las necesidades de tus usuarios.'
    },
    {
      title: 'Sitios web de principio a fin',
      description: 'Planificación, diseño, desarrollo y lanzamiento de sitios completos.'
    }
  ],
  experiences: [
    {period: 'ene. 2023 – actualidad', role: 'Especialista en Configuraciones Omnicanal', company: 'Chedraui', tone: 'chedraui'},
    {period: 'oct. 2021 – nov. 2022', role: 'Front-End Developer', company: 'Kavak', tone: 'kavak'}
  ],
  projects: [
    {num: '01', title: 'Ikni — Collaborative Shopping App', tags: ['Front-End', 'Diseño'], slug: 'ikni'},
    {num: '02', title: 'Food Mood UI Kit', tags: ['Front-End', 'Diseño'], slug: 'food-mood'},
    {num: '03', title: 'Terapify — Dashboard', tags: ['Diseño'], slug: 'terapify'}
  ],
  ctaHeadline: '¿Tienes un producto en mente? Hablemos.',
  ctaLabel: 'hectorcreative.dev',
  ctaSublabel: 'Si tienes una idea a medias o un producto que no termina de funcionar.',
  durationInSeconds: PROMO_DEFAULT_SECONDS
};
