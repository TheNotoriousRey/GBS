import { ConfigError } from './core/config.js';
import { RESOLUTION_PROFILES } from './core/schema.js';
import { GENERATORS } from './generators/index.js';
import { loadPresets } from './presets/index.js';
import { PALETTES } from './core/palettes.js';
import { loadJson, resolveJob, runGenerate } from './runner.js';

const BOOLEAN_FLAGS = new Set(['loop', 'pngSequence', 'resume', 'help']);

export function parseArgs(argv) {
  let command = 'generate';
  let rest = argv;
  const first = argv[0];
  if (first === 'generate' || first === 'batch') {
    command = first;
    rest = argv.slice(1);
  } else if (first === 'help' || first === '--help' || first === '-h') {
    return { command: 'help', flags: {} };
  } else if (first === 'list') {
    return { command: 'list', flags: {} };
  }

  const camelize = s => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
  const flags = {};
  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    if (!token.startsWith('--')) throw new Error(`Argumento inválido: ${token}`);
    let key, value;
    const eq = token.indexOf('=');
    if (eq !== -1) {
      key = camelize(token.slice(2, eq));
      value = token.slice(eq + 1);
    } else {
      key = camelize(token.slice(2));
      if (token.slice(2) === 'no-loop') {
        flags.loop = false;
        continue;
      }
      if (BOOLEAN_FLAGS.has(key)) {
        flags[key] = true;
        continue;
      }
      value = rest[++i];
      if (value === undefined) throw new Error(`Falta valor para --${token}`);
    }
    flags[key] = value;
  }
  return { command, flags };
}

function printHelp() {
  console.log(`Generative Background Studio

Uso:
  npm run generate -- [opciones]
  npm run batch -- --count N [opciones]
  node bin/gbs.js list

Opciones principales:
  --type <grid|circles|waves|particles|flowField|geometricPatterns|noiseBackground>  Generador
  --profile <1080p|vertical|square|720p>  Resolución predefinida
  --preset <nombre>             Preset base
  --config <archivo.json>       Cargar parámetros desde JSON
  --seed <entero>               Semilla determinista
  --width <px> --height <px>    Resolución (defecto 1920x1080)
  --fps <entero>                Fotogramas por segundo (24, 30, 60...)
  --duration <segundos>         Duración (defecto 5)
  --format <mp4|gif|png>        Formato de salida (defecto mp4)
  --quality <0-51|draft|standard|high>  Calidad H.264 (defecto 18)
  --intermediate <raw|png>      Intermedio hacia FFmpeg (defecto raw)
  --png-sequence                Guardar además la secuencia PNG
  --loop / --no-loop            Animación cíclica (defecto --loop)
  --output <directorio>         Carpeta de salida (defecto output)
  --index <entero>              Índice del nombre de archivo

Opciones de lote:
  --count <N>                   N variaciones con seeds derivadas
  --palettes <a,b,c>            Rotar paletas
  --jobs <archivo.json>         Array de trabajos
  --resume                      Omitir salidas ya completadas

Ejemplos:
  npm run generate -- --type grid --seed 12345
  npm run generate -- --preset minimal --format mp4
  npm run generate -- --type waves --width 1920 --height 1080 --fps 30
  npm run batch -- --type grid --count 20 --palette monochrome
`);
}

export async function main(argv = process.argv.slice(2)) {
  const { command, flags } = parseArgs(argv);
  if (command === 'help' || flags.help) {
    printHelp();
    return;
  }
  if (command === 'list') {
    console.log(`Generadores: ${Object.keys(GENERATORS).join(', ')}`);
    console.log(`Perfiles: ${Object.keys(RESOLUTION_PROFILES).join(', ')}`);
    console.log(`Presets: ${Object.keys(loadPresets()).join(', ')}`);
    console.log(`Paletas: ${Object.keys(PALETTES).join(', ')}`);
    return;
  }
  if (command === 'batch') {
    const { runBatch } = await import('./batch.js');
    const summary = await runBatch(flags);
    if (summary.failed > 0) process.exitCode = 1;
    return;
  }

  let fileJob = {};
  if (flags.config) {
    fileJob = loadJson(flags.config);
    if (Array.isArray(fileJob)) throw new ConfigError('Para lotes usa --jobs en lugar de --config');
    if (fileJob.studioVersion && fileJob.config && typeof fileJob.config === 'object') {
      fileJob = { ...fileJob.config, type: fileJob.generator || fileJob.config.type };
    }
  }
  const config = resolveJob(flags, fileJob);
  await runGenerate(config, { resume: Boolean(flags.resume) });
}
