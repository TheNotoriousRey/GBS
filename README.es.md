# Generative Background Studio

Español | [English](README.md)

CLI determinista para generar fondos animados minimalistas, abstractos y geométricos y exportarlos a MP4, GIF o secuencias PNG.

## Requisitos

- Node.js >= 20
- FFmpeg y FFprobe en el PATH (con `libx264`)

## Instalación

```bash
npm install
```

La única dependencia gráfica es `@napi-rs/canvas` (Skia con binarios precompilados para Linux, macOS y Windows; no requiere compilar nada ni instalar un navegador).

## Uso

```bash
npm run generate -- --type grid --seed 12345
npm run generate -- --type circles --seed 67890 --duration 10
npm run generate -- --preset minimal --format mp4
npm run generate -- --type waves --width 1920 --height 1080 --fps 30
npm run generate -- --config examples/grid-example.json
```

Listar generadores, presets y paletas:

```bash
node bin/gbs.js list
```

### Opciones

| Opción | Descripción | Defecto |
| --- | --- | --- |
| `--type <nombre>` | Generador: `grid`, `circles`, `waves`, `particles`, `flowField`, `geometricPatterns`, `noiseBackground` | — |
| `--preset <nombre>` | Preset base (`minimal` es alias de `minimal-monochrome`) | — |
| `--config <archivo.json>` | Parámetros desde JSON (o sidecar `.json` generado) | — |
| `--profile <1080p\|vertical\|square\|720p>` | Resolución predefinida (la overrides `--width`/`--height`) | — |
| `--seed <entero>` | Semilla determinista | aleatoria |
| `--width`, `--height` | Resolución en píxeles | 1920 × 1080 |
| `--fps`, `--duration` | Fotogramas por segundo y duración en segundos | 30, 5 |
| `--format <mp4\|gif\|png>` | Formato de salida | mp4 |
| `--quality <0-51\|draft\|standard\|high>` | CRF de H.264 (menor = mejor calidad) | 18 |
| `--intermediate <raw\|png>` | Datos enviados a FFmpeg | raw (RGBA) |
| `--png-sequence` | Guardar además los PNG en disco | false |
| `--loop` / `--no-loop` | Animación cíclica sin salto | --loop |
| `--output <carpeta>` | Directorio de salida | output |
| `--index <entero>` | Índice para el nombre de archivo | 1 |

### Parámetros comunes

`width`, `height`, `fps`, `duration`, `seed`, `backgroundColor`, `palette`, `speed`, `density`, `scale`, `opacity`, `amplitude`, `loop`.

### Parámetros por generador

- **grid**: `columns`, `rows`, `spacing`, `lineWeight`, `sizeVariation`, `driftSpeed`, `cellMode` (`opacity` / `size` / `both`), `warp`
- **circles**: `count`, `rings`, `distribution` (`concentric` / `grid` / `random`), `pulse`, `rotation`, `minRadius`, `strokeWeight`, `fillCells`
- **waves**: `lines`, `layers`, `frequency`, `waveHeight`, `phaseSpeed`, `noiseWarp`, `lineWeight`, `vertical`
- **particles**: `count`, `particleSize`, `orbit`, `trail`, `attraction`, `noiseDrift`, `connectDistance`
- **flowField**: `streamlines`, `steps`, `stepSize`, `fieldScale`, `curl`, `lineWeight`, `fade`
- **geometricPatterns**: `shape` (`triangle` / `square` / `hexagon` / `polygon`), `sides`, `tilesX`, `tilesY`, `symmetry`, `rotationSpeed`, `sizeVariation`, `lineWeight`, `fillCells`
- **noiseBackground**: `cellSize`, `texture`, `blobs`, `gradientAngle`, `contrast`

### Presets y paletas

Presets en `presets/*.json` (17 en total): `minimal-monochrome` (alias `minimal`), `dark-minimal`, `light-minimal`, `slow-motion-waves`, `monochrome-grid`, `soft-geometry`, `abstract-grid`, `concentric-circles`, `organic-flow`, `particle-drift`, `soft-constellation`, `organic-flow-field`, `linear-flow`, `modular-polygons`, `triangle-tessellation`, `noise-horizon`, `soft-gradient-texture`.

Paletas: `monochrome`, `dark-minimal`, `light-minimal`, `soft`, `abstract`, `warm`, `cool`.

También puedes definir una paleta propia con hexadecimales (entre 1 y 8 colores) para garantizar que un color concreto aparezca en las composiciones:

```bash
npm run generate -- --type grid --seed 100 --palette "#e63946,#f2f0eb,#222126"
npm run generate -- --preset organic-flow --palette "#00d4ff,#f2f0eb,#222126"
```

En JSON: `"palette": ["#e63946", "#f2f0eb", "#222126"]`. Si quieres ese color también como fondo, añade `--background-color "#e63946"` (o `"backgroundColor"` en JSON).

Para generar muchas variaciones: `npm run batch -- --type grid --count 20 --seed 1000 --palette "#e63946,#f2f0eb,#222126"`, o desde un archivo `batch.json` con un array de configuraciones completas (`npm run batch -- --jobs batch.json --resume`).

### Generación por lotes

```bash
npm run batch -- --type grid --count 20 --palette monochrome,abstract --seed 1000
npm run batch -- --jobs batch.json --resume
```

`batch.json` es un array de trabajos, cada uno con los mismos parámetros que `--config` (puede incluir `preset`).

### Reproducibilidad

Cada salida genera un sidecar `.json` con la configuración resuelta y la versión de la herramienta:

```bash
npm run generate -- --config output/grid_001_seed_12345.json
```

El mismo `seed` y la misma configuración producen exactamente los mismos fotogramas. En modo `--loop` se usan funciones periódicas y ruido muestreado sobre una circunferencia, de modo que el último fotograma enlaza con el primero sin salto. Para que el bucle siga siendo exacto, `speed` y `rotation` se redondean a vueltas enteras por ciclo.

## Arquitectura

```text
bin/gbs.js        CLI
src/cli.js        parseo de argumentos y ayuda
src/runner.js     resolución de configuración y orquestación de salida
src/batch.js      lotes
src/core/         config, schema, rng, noise, time, palettes, p5lite, renderer, engine
src/generators/   grid, circles, waves, particles, flowField, geometricPatterns, noiseBackground, index
src/export/       filename, frames, ffmpeg
src/presets/      cargador de presets JSON
presets/          presets editables
examples/         configuraciones de ejemplo
test/             determinismo, loop y exportación
```

`src/core/p5lite.js` ofrece una API tipo p5 (`background`, `fill`, `stroke`, `rect`, `circle`, `ellipse`, `arc`, `line`, `beginShape/vertex/endShape`, `push/pop`, `translate`, `rotate`, `scale`, `randomSeed`, `noiseSeed`, `random`, `noise`) sobre `@napi-rs/canvas`. El motor de exportación envía fotogramas RGBA por `stdin` a FFmpeg (o PNG si se usa `--intermediate png` / `--png-sequence`), evitando escribir cientos de archivos intermedios en disco.

### Añadir un generador

1. Crear `src/generators/<nombre>.js` exportando `{ name, params, setup(p, config, rng), render(p, config, state, time) }`.
2. Declarar sus parámetros en `GENERATOR_PARAMS` de `src/core/schema.js`.
3. Registrarlo en `src/generators/index.js`.

`render()` debe ser puro respecto a `time` (sin estado acumulativo entre fotogramas) y usar `angle(time)` / `loopNoise(...)` para mantener el bucle sin salto.

## Verificación

```bash
npm run lint
npm test
ffprobe -v error -select_streams v:0 \
  -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames \
  -show_entries format=duration -of default=noprint_wrappers=1 \
  output/grid_001_seed_12345.mp4
```
