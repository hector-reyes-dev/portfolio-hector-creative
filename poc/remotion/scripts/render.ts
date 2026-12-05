// Render programático: bundle -> selectComposition -> renderMedia.
// Uso: pnpm render:script <props.json> <salida.mp4>
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';
import {mkdir, readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {titleCardSchema} from '../src/schema.ts';

const COMPOSITION_ID = 'TitleCard';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const [propsArg, outArg] = process.argv.slice(2);
if (!propsArg || !outArg) {
  console.error('Uso: pnpm render:script <props.json> <salida.mp4>');
  process.exit(1);
}

// Falla temprano y con mensaje claro si el JSON no cumple el schema.
const inputProps = titleCardSchema.parse(JSON.parse(await readFile(propsArg, 'utf8')));

const started = Date.now();
let lastTenth = -1;
const serveUrl = await bundle({entryPoint: path.join(root, 'src/index.ts')});
const composition = await selectComposition({serveUrl, id: COMPOSITION_ID, inputProps});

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
  `Listo: ${outputLocation} (${composition.durationInFrames} frames @ ${composition.fps} fps, ${((Date.now() - started) / 1000).toFixed(1)} s)`
);
