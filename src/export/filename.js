import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const pkg = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8'));

export function buildBaseName(config) {
  const type = String(config.type || config.preset || 'custom').replace(/[^a-z0-9_-]/gi, '').toLowerCase() || 'custom';
  const index = String(config.index).padStart(3, '0');
  return `${type}_${index}_seed_${config.seed}`;
}

export function outputPath(config) {
  const base = buildBaseName(config);
  if (config.format === 'png') return join(config.output, base);
  return join(config.output, `${base}.${config.format}`);
}

export function writeSidecar(config, baseName) {
  const path = join(config.output, `${baseName}.json`);
  const data = {
    studioVersion: pkg.version,
    generator: config.type || null,
    config
  };
  writeFileSync(path, `${JSON.stringify(data, null, 2)}\n`);
  return path;
}
