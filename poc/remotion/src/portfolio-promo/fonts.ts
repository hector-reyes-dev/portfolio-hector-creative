import {useEffect, useState} from 'react';
import {cancelRender, continueRender, delayRender, staticFile} from 'remotion';

// Pesos servidos desde public/fonts (el sitio no incluye 600: el navegador resuelve 600 a 700).
const FACES = [
  {weight: '400', file: 'EudoxusSans-Regular.woff2'},
  {weight: '500', file: 'EudoxusSans-Medium.woff2'},
  {weight: '700', file: 'EudoxusSans-Bold.woff2'},
  {weight: '800', file: 'EudoxusSans-ExtraBold.woff2'}
] as const;

let loading: Promise<void> | null = null;

const loadEudoxus = () => {
  loading ??= Promise.all(
    FACES.map(async ({weight, file}) => {
      const face = new FontFace('Eudoxus Sans', `url('${staticFile(`fonts/${file}`)}') format('woff2')`, {
        weight,
        style: 'normal'
      });
      await face.load();
      document.fonts.add(face);
    })
  ).then(() => undefined);
  return loading;
};

// Bloquea el render hasta que las 4 fuentes cargan: nunca se renderiza con fallback.
export const useEudoxusFonts = () => {
  const [handle] = useState(() => delayRender('Cargando Eudoxus Sans'));
  useEffect(() => {
    loadEudoxus().then(
      () => continueRender(handle),
      (error: unknown) => cancelRender(error)
    );
  }, [handle]);
};
