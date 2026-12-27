import { createRenderer } from './renderer.js';
import { hashSeed, mulberry32 } from './rng.js';
import { createTime } from './time.js';

export function getTotalFrames(config) {
  return Math.max(1, Math.round(config.duration * config.fps));
}

export async function* iterateFrames(config, generator, startFrame = 0) {
  const renderer = createRenderer(config, config.seed);
  const rng = mulberry32(hashSeed(config.seed, generator.name));
  const total = getTotalFrames(config);

  try {
    const state = generator.setup ? generator.setup(renderer.p, config, rng) || {} : {};
    for (let frame = startFrame; frame < total; frame++) {
      const time = createTime(frame, total, config);
      renderer.p.background(config.backgroundColor);
      renderer.p.randomSeed(config.seed);
      renderer.p.noiseSeed(config.seed);
      generator.render(renderer.p, config, state, time);
      yield { frame, total, buffer: renderer.frameBuffer(config.intermediate) };
    }
  } finally {
    renderer.close();
  }
}

export function renderSingleFrame(config, generator, frame) {
  const renderer = createRenderer(config, config.seed);
  try {
    const rng = mulberry32(hashSeed(config.seed, generator.name));
    const state = generator.setup ? generator.setup(renderer.p, config, rng) || {} : {};
    const total = getTotalFrames(config);
    const time = createTime(frame % total, total, config);
    renderer.p.background(config.backgroundColor);
    renderer.p.randomSeed(config.seed);
    renderer.p.noiseSeed(config.seed);
    generator.render(renderer.p, config, state, time);
    return renderer.frameBuffer('png');
  } finally {
    renderer.close();
  }
}
