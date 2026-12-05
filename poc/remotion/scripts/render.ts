// Render programático: bundle -> selectComposition -> renderMedia.
// Uso: pnpm render:script [--composition=TitleCard|PortfolioPromo] <props.json> <salida.mp4>
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {mkdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import type {ZodType} from 'zod';
import {portfolioPromoSchema} from '../src/portfolio-promo/schema.ts';
import {titleCardSchema} from '../src/schema.ts';

const SCHEMAS: Record<string, ZodType<Record<string, unknown>>> = {
  TitleCard: titleCardSchema,
  PortfolioPromo: portfolioPromoSchema
};
const DEFAULT_COMPOSITION = 'TitleCard';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const args = process.argv.slice(2);
const flag = args.find((arg) => arg.startsWith('--composition='));
const [propsArg, outArg] = args.filter((arg) => !arg.startsWith('--'));
const compositionId = flag ? flag.slice('--composition='.length) : DEFAULT_COMPOSITION;
const schema = SCHEMAS[compositionId];

if (!propsArg || !outArg || !schema) {
  console.error(`Uso: pnpm render:script [--composition=${Object.keys(SCHEMAS).join('|')}] <props.json> <salida.mp4>`);
  process.exit(1);
}

// Falla temprano y con mensaje claro si el JSON no cumple el schema de la composición.
const inputProps = schema.parse(JSON.parse(await readFile(propsArg, 'utf8')));

const started = Date.now();
let lastTenth = -1;
const serveUrl = await bundle({
  entryPoint: path.join(root, 'src/index.ts'),
  // Mismo public/ que el sitio: staticFile() resuelve fuentes e imágenes sin copiarlas a la POC.
  publicDir: path.resolve(root, '../../public')
});
const composition = await selectComposition({serveUrl, id: compositionId, inputProps});

const outputLocation = path.resolve(outArg);
await mkdir(path.dirname(outputLocation), {recursive: true});
await renderMedia({
  composition,
  serveUrl,
  codec: 'h264',
  outputLocation,
  inputProps,
  onProgress: ({progress}) => {
    const tenth = Math.floor(progress * 10);
    if (tenth > lastTenth) {
      lastTenth = tenth;
      console.log(`Render ${tenth * 10}%`);
    }
  }
});

console.log(
  `Listo: ${outputLocation} (${composition.durationInFrames} frames @ ${composition.fps} fps, ${composition.width}x${composition.height}, ${((Date.now() - started) / 1000).toFixed(1)} s)`
);
