import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolveJob } from '../src/runner.js';
import { renderSingleFrame, iterateFrames } from '../src/core/engine.js';
import { getGenerator } from '../src/generators/index.js';

const hash = buffer => createHash('sha256').update(buffer).digest('hex');
const base = { width: 320, height: 180, fps: 10, duration: 1 };

const TYPES = ['grid', 'circles', 'waves', 'particles', 'flowField', 'geometricPatterns', 'noiseBackground'];

for (const type of TYPES) {
  test(`${type}: mismo seed y frame producen el mismo PNG`, () => {
    const config = resolveJob({ ...base, type, seed: 12345 });
    const generator = getGenerator(type);
    assert.equal(hash(renderSingleFrame(config, generator, 3)), hash(renderSingleFrame(config, generator, 3)));
  });

  test(`${type}: distinto seed cambia la composición`, () => {
    const a = resolveJob({ ...base, type, seed: 12345 });
    const b = resolveJob({ ...base, type, seed: 99999 });
    const generator = getGenerator(type);
    assert.notEqual(hash(renderSingleFrame(a, generator, 3)), hash(renderSingleFrame(b, generator, 3)));
  });

  test(`${type}: renderizar un frame aislado coincide con la secuencia`, async () => {
    const config = resolveJob({ ...base, type, seed: 555, intermediate: 'png' });
    const generator = getGenerator(type);
    let sequenceFrame = null;
    for await (const item of iterateFrames(config, generator)) {
      if (item.frame === 3) sequenceFrame = item.buffer;
    }
    assert.ok(sequenceFrame);
    assert.equal(hash(renderSingleFrame(config, generator, 3)), hash(sequenceFrame));
  });
}
