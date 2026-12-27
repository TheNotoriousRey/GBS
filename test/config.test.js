import test from 'node:test';
import assert from 'node:assert/strict';
import { ConfigError, normalizeConfig } from '../src/core/config.js';
import { loadPresets, getPreset } from '../src/presets/index.js';
import { parseArgs } from '../src/cli.js';
import { resolveJob } from '../src/runner.js';

test('valores por defecto y validación de parámetros', () => {
  const cfg = normalizeConfig({}, 'grid');
  assert.equal(cfg.width, 1920);
  assert.equal(cfg.fps, 30);
  assert.equal(cfg.loop, true);
  assert.equal(cfg.columns, 16);
  assert.throws(() => normalizeConfig({ width: 10 }, 'grid'), ConfigError);
  assert.throws(() => normalizeConfig({ fps: 'abc' }, 'grid'), ConfigError);
  assert.throws(() => normalizeConfig({ backgroundColor: 'rojo' }, 'grid'), ConfigError);
  assert.throws(() => normalizeConfig({ inventado: 1 }, 'grid'), ConfigError);
});

test('presets, alias y precedencia CLI > archivo > preset', () => {
  const presets = loadPresets();
  assert.ok(Object.keys(presets).length >= 8);
  assert.equal(getPreset('minimal').type, 'grid');
  const config = resolveJob({ preset: 'minimal', width: 640 }, { columns: 8, seed: 42 });
  assert.equal(config.width, 640);
  assert.equal(config.columns, 8);
  assert.equal(config.seed, 42);
  assert.equal(config.preset, 'minimal-monochrome');
});

test('perfiles de resolución y prioridad de --width explícito', () => {
  assert.equal(resolveJob({ profile: 'vertical', type: 'grid' }).width, 1080);
  assert.equal(resolveJob({ profile: 'vertical', type: 'grid' }).height, 1920);
  assert.equal(resolveJob({ profile: 'square', type: 'grid' }).width, 1080);
  assert.equal(resolveJob({ profile: 'square', width: 640, type: 'grid' }).width, 640);
  assert.throws(() => resolveJob({ profile: '4k', type: 'grid' }), ConfigError);
});

test('paletas personalizadas por CLI o JSON', () => {
  assert.equal(resolveJob({ type: 'grid', palette: 'ABSTRACT' }).palette, 'abstract');
  assert.deepEqual(
    resolveJob({ type: 'grid', palette: '#e63946,#f2f0eb,#222126' }).palette,
    ['#e63946', '#f2f0eb', '#222126']
  );
  assert.deepEqual(
    resolveJob({ type: 'grid', palette: ['#00d4ff', '#fff'] }).palette,
    ['#00d4ff', '#fff']
  );
  assert.throws(() => normalizeConfig({ palette: '#zzzzzz' }, 'grid'), ConfigError);
  assert.throws(() => normalizeConfig({ palette: 'inexistente' }, 'grid'), ConfigError);
});

test('parseo de argumentos en kebab-case y --no-loop', () => {
  const parsed = parseArgs(['generate', '--png-sequence', '--no-loop', '--fps=24', '--type', 'waves']);
  assert.equal(parsed.command, 'generate');
  assert.equal(parsed.flags.pngSequence, true);
  assert.equal(parsed.flags.loop, false);
  assert.equal(parsed.flags.fps, '24');
  assert.equal(parsed.flags.type, 'waves');
});
