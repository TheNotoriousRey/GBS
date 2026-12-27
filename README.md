# Generative Background Studio

[Español](README.es.md) | English

Deterministic CLI for generating minimalist, abstract and geometric animated backgrounds and exporting them to MP4, GIF or PNG sequences.

## Requirements

- Node.js >= 20
- FFmpeg and FFprobe on your `PATH` (with `libx264`)

## Installation

```bash
npm install
```

The only graphics dependency is `@napi-rs/canvas` (Skia with prebuilt binaries for Linux, macOS and Windows; no compilation or browser installation needed).

## Usage

```bash
npm run generate -- --type grid --seed 12345
npm run generate -- --type circles --seed 67890 --duration 10
npm run generate -- --preset minimal --format mp4
npm run generate -- --type waves --width 1920 --height 1080 --fps 30
npm run generate -- --config examples/grid-example.json
```

List generators, presets and palettes:

```bash
node bin/gbs.js list
```

### Options

| Option | Description | Default |
| --- | --- | --- |
| `--type <name>` | Generator: `grid`, `circles`, `waves`, `particles`, `flowField`, `geometricPatterns`, `noiseBackground` | — |
| `--preset <name>` | Base preset (`minimal` is an alias for `minimal-monochrome`) | — |
| `--config <file.json>` | Parameters from JSON (or a generated `.json` sidecar) | — |
| `--profile <1080p\|vertical\|square\|720p>` | Resolution preset (takes precedence over `--width`/`--height`) | — |
| `--seed <integer>` | Deterministic seed | random |
| `--width`, `--height` | Resolution in pixels | 1920 × 1080 |
| `--fps`, `--duration` | Frames per second and duration in seconds | 30, 5 |
| `--format <mp4\|gif\|png>` | Output format | mp4 |
| `--quality <0-51\|draft\|standard\|high>` | H.264 CRF (lower = better quality) | 18 |
| `--intermediate <raw\|png>` | Data piped to FFmpeg | raw (RGBA) |
| `--png-sequence` | Also save PNG frames to disk | false |
| `--loop` / `--no-loop` | Seamless cyclic animation | --loop |
| `--output <folder>` | Output directory | output |
| `--index <integer>` | Index used in the output filename | 1 |

### Common parameters

`width`, `height`, `fps`, `duration`, `seed`, `backgroundColor`, `palette`, `speed`, `density`, `scale`, `opacity`, `amplitude`, `loop`.

### Generator-specific parameters

- **grid**: `columns`, `rows`, `spacing`, `lineWeight`, `sizeVariation`, `driftSpeed`, `cellMode` (`opacity` / `size` / `both`), `warp`
- **circles**: `count`, `rings`, `distribution` (`concentric` / `grid` / `random`), `pulse`, `rotation`, `minRadius`, `strokeWeight`, `fillCells`
- **waves**: `lines`, `layers`, `frequency`, `waveHeight`, `phaseSpeed`, `noiseWarp`, `lineWeight`, `vertical`
- **particles**: `count`, `particleSize`, `orbit`, `trail`, `attraction`, `noiseDrift`, `connectDistance`
- **flowField**: `streamlines`, `steps`, `stepSize`, `fieldScale`, `curl`, `lineWeight`, `fade`
- **geometricPatterns**: `shape` (`triangle` / `square` / `hexagon` / `polygon`), `sides`, `tilesX`, `tilesY`, `symmetry`, `rotationSpeed`, `sizeVariation`, `lineWeight`, `fillCells`
- **noiseBackground**: `cellSize`, `texture`, `blobs`, `gradientAngle`, `contrast`

### Presets and palettes

Presets in `presets/*.json` (17 in total): `minimal-monochrome` (alias `minimal`), `dark-minimal`, `light-minimal`, `slow-motion-waves`, `monochrome-grid`, `soft-geometry`, `abstract-grid`, `concentric-circles`, `organic-flow`, `particle-drift`, `soft-constellation`, `organic-flow-field`, `linear-flow`, `modular-polygons`, `triangle-tessellation`, `noise-horizon`, `soft-gradient-texture`.

Named palettes: `monochrome`, `dark-minimal`, `light-minimal`, `soft`, `abstract`, `warm`, `cool`.

You can also define a custom palette with hex colors (1 to 8 colors) to make sure a specific color appears in the compositions:

```bash
npm run generate -- --type grid --seed 100 --palette "#e63946,#f2f0eb,#222126"
npm run generate -- --preset organic-flow --palette "#00d4ff,#f2f0eb,#222126"
```

In JSON: `"palette": ["#e63946", "#f2f0eb", "#222126"]`. To use that color as the background as well, add `--background-color "#e63946"` (or `"backgroundColor"` in JSON).

To generate many variations: `npm run batch -- --type grid --count 20 --seed 1000 --palette "#e63946,#f2f0eb,#222126"`, or use a `batch.json` file containing an array of complete configurations (`npm run batch -- --jobs batch.json --resume`).

### Batch generation

```bash
npm run batch -- --type grid --count 20 --palette monochrome,abstract --seed 1000
npm run batch -- --jobs batch.json --resume
```

`batch.json` is an array of jobs, each accepting the same parameters as `--config` (including `preset`). Failed jobs are reported without aborting the rest of the batch.

### Reproducibility

Every output generates a `.json` sidecar with the resolved configuration and the tool version:

```bash
npm run generate -- --config output/grid_001_seed_12345.json
```

The same seed and configuration produce exactly the same frames. In `--loop` mode, periodic functions and noise sampled around a circle make the last frame flow seamlessly into the first. To keep the loop exact, `speed` and `rotation` are rounded to whole turns per cycle.

## Architecture

```text
bin/gbs.js        CLI entry point
src/cli.js        argument parsing and help
src/runner.js     config resolution and output orchestration
src/batch.js      batch jobs
src/core/         config, schema, rng, noise, time, palettes, p5lite, renderer, engine
src/generators/   grid, circles, waves, particles, flowField, geometricPatterns, noiseBackground, index
src/export/       filename, frames, ffmpeg
src/presets/      JSON preset loader
presets/          editable presets
examples/         example configurations
test/             determinism, loop and export tests
```

`src/core/p5lite.js` provides a p5-like API (`background`, `fill`, `stroke`, `rect`, `circle`, `ellipse`, `arc`, `line`, `beginShape/vertex/endShape`, `push/pop`, `translate`, `rotate`, `scale`, `randomSeed`, `noiseSeed`, `random`, `noise`) on top of `@napi-rs/canvas`. The export engine pipes RGBA frames into FFmpeg via `stdin` (or PNG with `--intermediate png` / `--png-sequence`), avoiding hundreds of intermediate files on disk.

### Adding a generator

1. Create `src/generators/<name>.js` exporting `{ name, params, setup(p, config, rng), render(p, config, state, time) }`.
2. Declare its parameters in `GENERATOR_PARAMS` in `src/core/schema.js`.
3. Register it in `src/generators/index.js`.

`render()` must be pure with respect to `time` (no accumulated state between frames) and use `angle(time)` / `loopNoise(...)` to keep the loop seamless.

## Verification

```bash
npm run lint
npm test
ffprobe -v error -select_streams v:0 \
  -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames \
  -show_entries format=duration -of default=noprint_wrappers=1 \
  output/grid_001_seed_12345.mp4
```
