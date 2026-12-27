import { randomInt } from 'node:crypto';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ConfigError, normalizeConfig, resolvePresetName } from './core/config.js';
import { RESOLUTION_PROFILES } from './core/schema.js';
import { getGenerator } from './generators/index.js';
import { iterateFrames, getTotalFrames } from './core/engine.js';
import { getPreset } from './presets/index.js';
import { checkTools, encodeStream } from './export/ffmpeg.js';
import { buildBaseName, outputPath, writeSidecar } from './export/filename.js';
import { ensureDir, findResumeFrame, writeFramePng } from './export/frames.js';

export function loadJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (err) {
    throw new Error(`No se pudo leer JSON "${path}": ${err.message}`);
  }
}

export function resolveJob(overrides = {}, fileJob = {}) {
  const presetName = overrides.preset || fileJob.preset || null;
  const presetData = presetName ? getPreset(presetName) : {};
  const type = overrides.type || fileJob.type || presetData.type;
  if (!type) throw new ConfigError('Se requiere --type <grid|circles|waves> o --preset <nombre>');

  const profileName = overrides.profile || fileJob.profile;
  if (profileName && !RESOLUTION_PROFILES[profileName]) {
    throw new ConfigError(`Perfil desconocido: "${profileName}". Disponibles: ${Object.keys(RESOLUTION_PROFILES).join(', ')}`);
  }
  const profileDims = profileName ? RESOLUTION_PROFILES[profileName] : {};

  const fileParams = {};
  for (const [key, value] of Object.entries(fileJob)) {
    if (!['preset', 'type', 'config', 'params', 'profile'].includes(key)) fileParams[key] = value;
  }
  const cliParams = {};
  for (const [key, value] of Object.entries(overrides)) {
    if (!['preset', 'config', 'resume', 'help', 'profile'].includes(key)) cliParams[key] = value;
  }
  const raw = {
    ...profileDims,
    ...presetData,
    ...(fileJob.config || {}),
    ...(fileJob.params || {}),
    ...fileParams,
    ...cliParams
  };
  if (raw.seed === undefined) raw.seed = randomInt(1, 1000000000);
  const config = normalizeConfig(raw, type);
  config.preset = presetName ? resolvePresetName(presetName) : null;
  return config;
}

async function* teePngFrames(frames, dir, startFrame) {
  for await (const item of frames) {
    if (item.frame >= startFrame) writeFramePng(dir, item.frame, item.buffer);
    yield item;
  }
}

export async function runGenerate(config, options = {}) {
  checkTools();
  const generator = getGenerator(config.type);
  const outDir = config.output;
  ensureDir(outDir);
  const base = buildBaseName(config);
  const sidecarPath = join(outDir, `${base}.json`);

  if (options.resume && existsSync(sidecarPath)) {
    if (config.format === 'png') {
      const seqDir = outputPath(config);
      if (findResumeFrame(seqDir, getTotalFrames(config)) === getTotalFrames(config)) {
        console.log(`Omitido (completo): ${seqDir}`);
        return;
      }
    } else if (existsSync(outputPath(config))) {
      console.log(`Omitido (existe): ${outputPath(config)}`);
      return;
    }
  }

  if (config.format === 'png' || config.pngSequence) {
    const seqDir = config.format === 'png' ? outputPath(config) : join(outDir, base);
    const effective = { ...config, intermediate: 'png' };
    const startFrame = options.resume ? findResumeFrame(seqDir, getTotalFrames(effective)) : 0;
    const frames = iterateFrames(effective, generator, startFrame);

    if (config.format === 'png') {
      for await (const { frame, buffer } of frames) writeFramePng(seqDir, frame, buffer);
      writeSidecar(effective, base);
      console.log(`PNG sequence: ${seqDir} (${getTotalFrames(effective)} frames) + ${sidecarPath}`);
      return;
    }

    const video = outputPath(config);
    const info = await encodeStream(effective, teePngFrames(frames, seqDir, startFrame), video);
    writeSidecar(effective, base);
    console.log(`${config.format.toUpperCase()}: ${video} (${info.codec}, ${info.width}x${info.height}, ${info.fps} fps, ${info.duration}s)`);
    console.log(`PNG: ${seqDir} · config: ${sidecarPath}`);
    return;
  }

  const video = outputPath(config);
  const info = await encodeStream(config, iterateFrames(config, generator), video);
  writeSidecar(config, base);
  console.log(`${config.format.toUpperCase()}: ${video} (${info.codec}, ${info.width}x${info.height}, ${info.fps} fps, ${info.duration}s)`);
  console.log(`Config: ${sidecarPath}`);
}
