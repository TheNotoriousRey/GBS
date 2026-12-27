import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveJob } from '../src/runner.js';
import { getGenerator } from '../src/generators/index.js';
import { createRenderer } from '../src/core/renderer.js';
import { hashSeed, mulberry32 } from '../src/core/rng.js';
import { createTime } from '../src/core/time.js';
import { getTotalFrames } from '../src/core/engine.js';

function renderAt(config, generator, frame) {
  const renderer = createRenderer(config, config.seed);
  const rng = mulberry32(hashSeed(config.seed, generator.name));
  const state = generator.setup(renderer.p, config, rng) || {};
  const time = createTime(frame, getTotalFrames(config), config);
  renderer.p.background(config.backgroundColor);
  renderer.p.randomSeed(config.seed);
  renderer.p.noiseSeed(config.seed);
  generator.render(renderer.p, config, state, time);
  const rgba = renderer.frameBuffer('raw');
  renderer.close();
  return rgba;
}

function meanChannelDiff(a, b) {
  let sum = 0, count = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i += 4) {
    sum += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]);
    count += 3;
  }
  return sum / count;
}

const TYPES = ['grid', 'circles', 'waves', 'particles', 'flowField', 'geometricPatterns', 'noiseBackground'];

for (const type of TYPES) {
  test(`${type}: bucle continuo (frame 0 ≈ frame total) con movimiento`, () => {
    const config = resolveJob({ type, seed: 2026, width: 320, height: 180, fps: 10, duration: 1, loop: true });
    const generator = getGenerator(type);
    const total = getTotalFrames(config);
    const first = renderAt(config, generator, 0);
    const end = renderAt(config, generator, total);
    const middle = renderAt(config, generator, Math.floor(total / 2));
    const seam = meanChannelDiff(first, end);
    const motion = meanChannelDiff(first, middle);
    assert.ok(seam < 2, `salto en el bucle demasiado alto: ${seam.toFixed(3)}`);
    assert.ok(motion > 0.5, `animación casi estática: ${motion.toFixed(3)}`);
  });
}
