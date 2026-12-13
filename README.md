# Portfolio Hector Creative

Portafolio profesional y carta de servicios de Héctor Reyes, con una arquitectura `Atomic Modular Stack`.

## Stack
- Astro 7 (salida estática)
- Tailwind CSS v4 (`@tailwindcss/vite`)
- GSAP
- TypeScript estricto
- Content Collections con `zod`
- Vitest 5 (pruebas), Stryker 10 (mutación) y `dependency-cruiser` (límites entre capas)

## Requisitos
- Node `>=22.0.0`
- pnpm 10 (versión fijada en `packageManager`; actívala con `corepack enable`)

## Estructura principal
- `src/components`: UI kit en `atoms`, `molecules`, `organisms` y `templates`
- `src/features`: lógica contextual por dominio
- `src/layouts`: wrappers base de documento y app
- `src/pages`: rutas (`/` y `404`)
- `src/lib`: helpers, core y servicios
- `src/content`: colecciones tipadas para contenido
- `src/styles`: entrada global, temas y capas CSS compartidas

## Comandos
```bash
pnpm install --frozen-lockfile
pnpm dev               # servidor de desarrollo
pnpm check             # astro check (tipos)
pnpm test              # Vitest
pnpm check:boundaries  # dependency-cruiser sobre src/
pnpm build             # genera dist/
pnpm preview           # sirve dist/ localmente
pnpm test:mutation     # Stryker (manual, no corre en CI)
```

## CI
`.github/workflows/ci.yml` corre en cada `pull_request` y en `push` a `main`: `pnpm install --frozen-lockfile`, `pnpm check`, `pnpm test`, `pnpm check:boundaries` y `pnpm build`. La mutación con Stryker queda fuera del CI bloqueante.

## Despliegue (Railway Websites)
El sitio es estático. Railway Websites lo construye con Railpack usando `pnpm build` y publica `dist/`. `dist/404.html` se sirve como página de error. No hay adaptador SSR.

## Notas
- `components` debe permanecer presentacional y reutilizable.
- `features` concentra lógica de negocio, estado y flujos.
- `src/lib/core/gsap.ts` es el punto único de acceso a GSAP.
- Las colecciones `posts`, `projects`, `experiments`, `packages`, `components` y `resources` están definidas en `src/content.config.ts`.
