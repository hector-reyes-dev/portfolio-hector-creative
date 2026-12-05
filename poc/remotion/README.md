# POC: Remotion para video programático

Issue [#1](https://github.com/hector-reyes-dev/portfolio-hector-creative/issues/1). POC aislada: tiene su propio `package.json` y `pnpm-lock.yaml`, y no toca el sitio Astro ni las dependencias de la raíz.

Versiones instaladas (fijas, sin `^`): `remotion`, `@remotion/*` 4.0.548 · `react` 19.3.1 · `zod` 4.6.7 · `typescript` 7.0.2. Los paquetes `remotion` y `@remotion/*` deben tener exactamente la misma versión.

## Qué contiene

| Ruta | Para qué |
| --- | --- |
| `src/schema.ts` | Schema zod de las props, `defaultProps` y constantes (fps, resolución). Sin JSX, para que lo importen la composición y el script. |
| `src/TitleCard.tsx` | Composición demo genérica: título, subtítulo, tres colores y duración. `calculateMetadata` deriva la duración de `durationInSeconds`. |
| `src/Root.tsx`, `src/index.ts` | Registro de la composición `TitleCard` (con `schema` y `defaultProps`). |
| `scripts/render.ts` | Render programático: `bundle` → `selectComposition` → `renderMedia`. Lee un JSON, lo valida con el schema y escribe un `.mp4`. |
| `props/a.json`, `props/b.json` | Dos juegos de props distintos (3 s fondo oscuro / 6 s fondo claro). |

## Supuestos (nadie definió estos valores)

- Resolución **1280×720** y **30 fps**: elegidos por mí para que el render sea rápido. Están en `src/schema.ts`.
- Duración por defecto **5 s**, configurable con la prop `durationInSeconds` (el schema acepta 1 a 60).
- Codec `h264`, contenedor `.mp4` (valores por defecto de Remotion).
- La POC vive en `poc/remotion/` (supuesto del issue).

## Requisitos

Node ≥ 22.18 (el script se ejecuta con `node scripts/render.ts`, que usa type stripping nativo), pnpm 10.28.0 y `ffmpeg`/`ffprobe` solo para inspeccionar resultados.

## Comandos

Todos desde `poc/remotion/`.

```bash
pnpm install                 # instala dependencias de la POC
pnpm typecheck               # tsc --noEmit
pnpm studio                  # Remotion Studio en http://localhost:3000 (composición TitleCard)
```

Render por CLI con `--props` (archivo JSON; también acepta JSON en línea):

```bash
pnpm render:cli out/cli-a.mp4 --props=props/a.json
pnpm render:cli out/cli-b.mp4 --props=props/b.json
pnpm render:cli out/cli-default.mp4          # usa defaultProps
```

Render programático (lee el JSON, valida con zod, genera el `.mp4`):

```bash
pnpm render:script props/a.json out/script-a.mp4
pnpm render:script props/b.json out/script-b.mp4
```

Frame de muestra (`--frame` empieza en 0):

```bash
pnpm still out/a-frame60.png --props=props/a.json --frame=60
```

Inspección:

```bash
ffprobe -v error -show_entries format=duration,size,bit_rate:stream=codec_name,width,height,r_frame_rate,nb_frames,pix_fmt -of default=nw=1 out/cli-a.mp4
```

`out/` está en `.gitignore`; ningún video se versiona.

## Mediciones reales

Equipo: Apple M4 Pro (arm64), macOS, Node 22.23.1, pnpm 10.28.0, ffmpeg 9.0.2. Concurrencia que eligió Remotion: 6x. Tiempos con `/usr/bin/time -p` (pared, incluye arranque de pnpm, bundle y codificación). Una o dos muestras por caso, con caché caliente: son orientativos, no un benchmark.

| Render | Props | Frames | Tiempo | Tamaño | ffprobe |
| --- | --- | --- | --- | --- | --- |
| `cli-a.mp4` | `props/a.json` | 90 | 4.64 s | 49 962 B | h264, yuv420p, 1280×720, 30 fps, 3.000000 s |
| `cli-b.mp4` | `props/b.json` | 180 | 3.50 s | 59 080 B | h264, yuv420p, 1280×720, 30 fps, 6.000000 s |
| `cli-default.mp4` | `defaultProps` | 150 | 3.34 s | 59 350 B | h264, yuv420p, 1280×720, 30 fps, 5.000000 s |
| `script-a.mp4` | `props/a.json` | 90 | 2.80 s y 3.34 s | 49 962 B | igual que `cli-a` |
| `script-b.mp4` | `props/b.json` | 180 | 3.39 s | 59 080 B | igual que `cli-b` |

Costos de instalación y primer uso:

- `pnpm install` con caché de pnpm caliente: 1 s (8.2 s con descargas). `node_modules` pesa ~1.1 GB, de los cuales ~459 MB están en `node_modules/.remotion`.
- La primera ejecución de un render o de `remotion compositions` descargó **Chrome Headless Shell (140.3 MB)** a `node_modules/.remotion`. Requiere red una vez.

### Comprobación de que las props cambian el video

- Duración distinta: 3.000000 s (90 frames) con `a.json` vs 6.000000 s (180 frames) con `b.json`, sin tocar el código.
- Frame 60 distinto: md5 del frame 60 de `cli-a` `5099929e…` vs `cli-b` `7ed80977…`. Los stills de `remotion still` también difieren (fondo oscuro con barra azul vs fondo crema con barra roja).
- CLI y script producen el mismo resultado visual: el md5 del frame 60 es igual entre `cli-a` y `script-a`, y entre `cli-b` y `script-b`. Los `.mp4` de CLI y script tienen el mismo tamaño en bytes; no comparé los archivos byte a byte.

### Studio

`pnpm studio` abre la composición `TitleCard` (HTTP 200 y captura con el panel de props generado desde el schema: `title`, `subtitle`, colores, `durationInSeconds`). Solo verifiqué que carga y muestra el schema; no edité props de forma interactiva.

## Licencia (solo lo que dice la página, no es asesoría legal)

La página [License & Pricing](https://www.remotion.dev/docs/license/pricing) (consultada el 2026-12-05) dice, en resumen:

- Free License: individuos y empresas de hasta 3 personas, uso comercial ilimitado, sujeto a los [Terms](https://www.remotion.dev/docs/terms).
- Company License: se requiere si no se califica para la Free License. "Remotion for Automators" cuesta $0.01 por render (mínimo $100 al mes); "Remotion for Creators" cuesta $25 al mes por asiento.
- Enterprise License: desde $500 al mes.

Más detalle en el [License FAQ](https://www.remotion.dev/docs/license/faq) y en [LICENSE.md](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md). La [página de telemetría](https://www.remotion.dev/docs/telemetry) dice que el render en servidor solo envía telemetría cuando se configura una `licenseKey`; en esta POC no se configuró ninguna. Decidir si aplica a Héctor o a un uso futuro queda pendiente de que lo revise él.

## Evaluación para agentes

### Conclusiones

- **Encaja bien como "JSON → mp4".** Un agente solo necesita producir un JSON con las props y ejecutar un comando; no edita código de la composición. Un render de 3 a 6 s a 720p tardó 3 a 5 s en esta máquina.
- **El schema zod funciona como contrato.** El mismo schema alimenta Studio, el tipado y la validación del script. `scripts/render.ts` falla antes de renderizar si el JSON no cumple el schema (probado con un título vacío: sale con código 1 y el error de zod).
- **Resultado reproducible.** Mismas props por CLI y por script dan el mismo frame (md5 igual).
- **Verificable sin ver el video.** `ffprobe` (duración, resolución, códec) y `remotion still --frame=N` dan evidencia mecánica; un agente puede comprobar duración y contenido de frames concretos.
- La duración dinámica se resuelve con `calculateMetadata`; no hace falta editar `durationInFrames`.

### Fricciones observadas

- **El CLI no valida el schema.** `pnpm render:cli out/bad.mp4 --props=<json con title vacío>` terminó con código 0 y generó un `.mp4` de 13.2 kB (evidencia en `.artifacts/render/cli-invalid-cheap.txt`). En otra prueba, con `durationInSeconds: 999` (el schema acepta máximo 60), el CLI renderizó el video completo en ~225 s (1.7 MB) en vez de rechazar las props; esa corrida no conservé su salida y no capturé su código de salida. Para agentes conviene usar el script (valida) y no el CLI directo.
- **Primer uso pesado:** descarga de ~140 MB de Chrome Headless Shell y ~1.1 GB de `node_modules`. Un entorno sin red o con poco disco fallará o será lento.
- **Studio avisa "Can't save default props: Could not find or extract defaultProps".** `defaultProps` en `Root.tsx` es una referencia a una constante, no un literal inline, y Studio no puede reescribir el código fuente para guardar cambios. No afecta al render ni a editar props en el panel.
- **pnpm 10 ignora el script de `esbuild`** ("Ignored build scripts: esbuild@0.28.1"). Todo funcionó igual, pero el aviso aparece en cada instalación.
- **Versiones acopladas:** todos los paquetes `remotion`/`@remotion/*` deben ser idénticos; una actualización parcial rompe.
- **`scripts/render.ts` hace `bundle` en cada ejecución.** Para muchos videos conviene bundlear una vez y reutilizar `serveUrl`; no lo implementé (fuera de la POC).
- **Salida del CLI ruidosa** (una línea por frame renderizado). En el script limité el progreso a un mensaje cada 10 %.

### Riesgos

- **Licencia:** depende del tamaño de la empresa y del uso (ver sección anterior). No evaluado para el uso previsto.
- **Entorno de render:** necesita Chrome headless y librerías del sistema. No probé Linux, contenedores ni CI.
- **Alcance de la prueba:** solo texto y colores con fuentes del sistema (`system-ui`). No probé imágenes, audio, video de entrada, fuentes web ni datos remotos; esos casos añaden fallos (descargas, sincronía de carga) que esta POC no cubre.
- **Escala:** los tiempos son de una composición trivial a 720p. Composiciones más pesadas, 1080p o más duración escalarán distinto; no medido.
- **Props sin acotar desde el CLI** (ver fricciones): un agente con el CLI puede pedir videos enormes sin querer.
- **Dependencias grandes y cambiantes** (TypeScript 7, React 19, Node con type stripping): el script requiere Node ≥ 22.18.

### Siguiente paso sugerido

Si se continúa: envolver el script como único punto de entrada para agentes (validación obligatoria y límites), bundlear una sola vez por lote, y probar en el entorno donde correría la automatización (CI o servidor) antes de decidir sobre la licencia.
