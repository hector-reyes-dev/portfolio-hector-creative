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
| `src/portfolio-promo/` | Composición `PortfolioPromo` (pieza promocional de 18 s con el diseño del sitio): `schema.ts`, `tokens.ts`, `fonts.ts`, `PortfolioPromo.tsx`, `Dock.tsx`, `scene.tsx`, `motion.ts`, `ui.tsx`, `icons.tsx`, `ProjectThumbs.tsx` y `scenes/` (5 escenas). |
| `props/portfolio-promo-light.json`, `props/portfolio-promo-dark.json` | Presets de `PortfolioPromo` con copy real en español (tema claro y oscuro). |
| `remotion.config.ts` | `Config.setPublicDir('../../public')`: el CLI usa el `public/` del sitio, sin duplicar archivos. |

## Supuestos (nadie definió estos valores)

- Resolución **1280×720** y **30 fps**: elegidos por mí para que el render sea rápido. Están en `src/schema.ts`.
- Duración por defecto **5 s**, configurable con la prop `durationInSeconds` (el schema acepta 1 a 60).
- Codec `h264`, contenedor `.mp4` (valores por defecto de Remotion).
- La POC vive en `poc/remotion/` (supuesto del issue).

Supuestos de `PortfolioPromo` (el brief no los fijó o los fijó solo en parte):

- **1920×1080, 30 fps, 18 s por defecto** (`durationInSeconds` de 10 a 30). Al cambiar la duración se reescalan las ventanas de las 5 escenas y su coreografía interna (factor `durationInSeconds / 18`).
- **Escala visual ×1.75** (`U` en `tokens.ts`): los tokens de `DESIGN.md` están en px de CSS para un viewport web; se multiplican por 1.75 para 1080p. No se inventaron radios, colores ni curvas.
- **Peso 600:** el sitio solo incluye Regular, Medium, Bold y ExtraBold de Eudoxus Sans (no hay 600). Se cargan 400, 500, 700 y 800 y el navegador resuelve 600 a 700, igual que en el sitio.
- **Serif:** `"Iowan Old Style", Georgia, serif` es una fuente del sistema. En macOS se renderiza Iowan Old Style; en Linux caería a Georgia o a la serif por defecto. No está empaquetada.
- **Miniaturas de proyecto:** las imágenes `/assets/projects/*.webp` no existen en `main`; se dibujaron miniaturas geométricas sobre los degradados reales de `cards.css`. Los números de las tarjetas son 01, 02 y 03 (no los del sitio: 01, 04 y 07).
- **Microcopy mío, no del sitio:** "Trabaja conmigo" (rótulo de la ventana; es la etiqueta del dock del sitio), "Experiencia", "Activo/Desactivado", el botón "Así se siente" y los textos secundarios de la escena 4 ("Me importan el detalle y el rendimiento." y "No solo al mirarla." salen de la bio del sitio, recortados). El botón de cierre apunta a `hectorcreative.dev` solo como texto.
- **Botón 3D:** el borde sólido del botón primario es de 3 px × 1.75 (5.25 px), en `#00535b` (claro) y `#0891b2` (oscuro) según `light.css`/`dark.css`.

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

### PortfolioPromo (pieza promocional)

```bash
pnpm render:promo            # out/portfolio-promo-light.mp4 (tema claro)
pnpm render:promo:dark       # out/portfolio-promo-dark.mp4 (tema oscuro)
pnpm still:promo out/promo-f285.png --frame=285      # frame de muestra con el preset claro
pnpm exec remotion still src/index.ts PortfolioPromo out/promo-dark-f500.png --props=props/portfolio-promo-dark.json --frame=500

# Equivalente largo del script programático (valida el JSON con el schema de la composición):
pnpm render:script --composition=PortfolioPromo props/portfolio-promo-light.json out/mi-video.mp4
pnpm render:script props/a.json out/script-a.mp4      # sin --composition sigue siendo TitleCard
```

`scripts/render.ts` acepta `--composition=TitleCard|PortfolioPromo` (por defecto `TitleCard`), valida el JSON con el schema zod de esa composición y pasa `publicDir: ../../public` a `bundle()`. `staticFile()` consume directamente `fonts/EudoxusSans-*.woff2`, `assets/branding/hector-reyes.png` y `assets/footer_image_{light,dark}.png` del sitio; no se copió ningún archivo.

Las 5 escenas (tiempos de la pieza de 18 s) y el dock de vidrio, cuyo estado activo sigue la escena:

| Escena | Ventana | Dock |
| --- | --- | --- |
| Apertura e identidad: retrato, fichas que se resuelven en "Héctor Reyes", rol y firma serif | 0 a 4 s | Acerca de mí |
| Propuesta de valor: ventana de vidrio, 3 servicios y experiencia (Chedraui, Kavak) | 3.7 a 7.5 s | Servicios |
| Proyectos documentados: 3 tarjetas con degradados de marca y chips del método | 7.2 a 11.8 s | Proyectos |
| Detalle táctil: switch que pasa a teal y botón 3D con cursor | 11.5 a 14.5 s | Detalle |
| Cierre: arte de montañas, lockup y botón `hectorcreative.dev` | 14.2 a 18 s | Contacto |

## Mediciones reales

Equipo: Apple M4 Pro (arm64), macOS, Node 22.23.1, pnpm 10.28.0, ffmpeg 9.0.2. Concurrencia que eligió Remotion: 6x. Tiempos con `/usr/bin/time -p` (pared, incluye arranque de pnpm, bundle y codificación). Una o dos muestras por caso, con caché caliente: son orientativos, no un benchmark.

| Render | Props | Frames | Tiempo | Tamaño | ffprobe |
| --- | --- | --- | --- | --- | --- |
| `cli-a.mp4` | `props/a.json` | 90 | 4.64 s | 49 962 B | h264, yuv420p, 1280×720, 30 fps, 3.000000 s |
| `cli-b.mp4` | `props/b.json` | 180 | 3.50 s | 59 080 B | h264, yuv420p, 1280×720, 30 fps, 6.000000 s |
| `cli-default.mp4` | `defaultProps` | 150 | 3.34 s | 59 350 B | h264, yuv420p, 1280×720, 30 fps, 5.000000 s |
| `script-a.mp4` | `props/a.json` | 90 | 2.80 s y 3.34 s | 49 962 B | igual que `cli-a` |
| `script-b.mp4` | `props/b.json` | 180 | 3.39 s | 59 080 B | igual que `cli-b` |

`PortfolioPromo` (1920×1080, 30 fps, 540 frames, fuentes woff2 y PNG reales; render con `pnpm render:promo*`, tiempos con `/usr/bin/time -p`, una muestra cada uno, caché caliente):

| Render | Props | Tiempo | Tamaño | ffprobe |
| --- | --- | --- | --- | --- |
| `portfolio-promo-light.mp4` | `portfolio-promo-light.json` | 15.83 s | 2 553 347 B | h264, yuv420p, 1920×1080, 30 fps, 540 frames, 18.000000 s |
| `portfolio-promo-dark.mp4` | `portfolio-promo-dark.json` | 15.92 s | 2 631 995 B | h264, yuv420p, 1920×1080, 30 fps, 540 frames, 18.000000 s |
| variante 10 s (claro) | `durationInSeconds: 10` | 10.10 s | 1 823 583 B | 1920×1080, 300 frames, 10.000000 s |

Los assets que consume el render son 4 woff2 (~168 KB), el retrato PNG (473 KB) y el arte de montañas PNG (1.9 MB por tema). La regresión de `TitleCard` se comprobó: `pnpm render:script props/a.json out/script-a.mp4` da el mismo tamaño (49 962 B) y el mismo md5 del frame 60 (`5099929e…`) que antes de esta ampliación.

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

### Actualización tras `PortfolioPromo`

- **Un video "real" con el diseño del sitio es viable por props.** Los tokens de `DESIGN.md` se trasladaron a `tokens.ts` y el JSON solo cambia texto, tema, proyectos y duración. Cambiar `theme` de `light` a `dark` cambia paleta, glass, sombras y el arte de montañas sin tocar la composición. El render de 18 s a 1080p tardó ~16 s de pared en esta máquina, con ~2.6 MB por video.
- **Reutilizar `public/` sin duplicar funciona** con `Config.setPublicDir('../../public')` (CLI y Studio) y `publicDir` en `bundle()` (script). Costo: `bundle()` copia el `public/` completo del sitio en cada ejecución; si ese directorio crece, el bundle crece.
- **Fuentes:** `FontFace` + `delayRender`/`continueRender` garantiza que el render espera a Eudoxus Sans; en las capturas y en frames extraídos del `.mp4` aparece la tipografía real, no el fallback. La serif depende del sistema (ver supuestos), así que el mismo JSON puede dar resultados distintos en macOS y Linux. Es el riesgo de reproducibilidad más concreto que apareció.
- **La coreografía es código, no datos.** Un agente puede cambiar textos y duración, pero cambiar el orden o el diseño de las escenas exige editar componentes. El schema acota longitudes de listas (3 servicios, 2 experiencias, 3 proyectos) porque el layout está dimensionado para eso; textos mucho más largos que los de los presets pueden desbordar. No hay una validación de desborde: solo la revisión visual de stills.
- **Verificación visual obligatoria.** Un agente no ve el video; las comprobaciones mecánicas (`ffprobe`, tamaño, duración) no detectan un texto cortado o un contraste pobre. Los stills de `remotion still` en frames clave fueron lo que permitió detectar y corregir problemas de layout de la escena 4.
- **Duración dinámica con costo de diseño:** `durationInSeconds` reescala ventanas y coreografía (probado con 10 s), pero con 30 s las escenas quedan más largas y las animaciones se ven más lentas, no con más contenido; el rango 10 a 30 se eligió sin validar la estética en los extremos más allá de la variante de 10 s.
- **Sigue sin cubrirse:** Linux/CI, Lambda, audio, imágenes de proyecto reales (`.webp`, ausentes en `main`), y la validación legal de licencia para el uso previsto.

### Siguiente paso sugerido

Si se continúa: envolver el script como único punto de entrada para agentes (validación obligatoria y límites), bundlear una sola vez por lote, y probar en el entorno donde correría la automatización (CI o servidor) antes de decidir sobre la licencia.
