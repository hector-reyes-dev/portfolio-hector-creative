import {Config} from '@remotion/cli/config';

// Reutiliza public/ del sitio (fuentes, retrato, arte de montañas) sin duplicar archivos.
// Se resuelve contra el directorio desde el que se ejecuta el CLI: poc/remotion/.
Config.setPublicDir('../../public');
