import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { resolvePresetName } from '../core/config.js';

const PRESETS_DIR = new URL('../../presets', import.meta.url);

export function loadPresets() {
  const dir = PRESETS_DIR.pathname;
  const presets = {};
  for (const file of readdirSync(dir).filter(f => f.endsWith('.json')).sort()) {
    const data = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    Object.assign(presets, data);
  }
  return presets;
}

export function getPreset(name) {
  const presets = loadPresets();
  const resolved = resolvePresetName(name);
  const preset = presets[resolved];
  if (!preset) {
    throw new Error(`Preset desconocido: "${name}". Disponibles: ${Object.keys(presets).join(', ')}`);
  }
  return { ...preset };
}
