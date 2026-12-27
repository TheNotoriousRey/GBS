import { colorAt, withAlpha } from '../core/palettes.js';
import { loopNoise, TAU } from '../core/time.js';
import { range } from '../core/rng.js';

export default {
  name: 'flowField',
  setup(p, config, rng) {
    const starts = [];
    const cols = Math.max(1, Math.ceil(Math.sqrt(config.streamlines * config.width / config.height)));
    const rows = Math.max(1, Math.ceil(config.streamlines / cols));
    for (let r = 0; r < rows && starts.length < config.streamlines; r++) {
      for (let c = 0; c < cols && starts.length < config.streamlines; c++) {
        starts.push({
          x: ((c + 0.5) / cols) * config.width + range(rng, -0.4, 0.4) * (config.width / cols),
          y: ((r + 0.5) / rows) * config.height + range(rng, -0.4, 0.4) * (config.height / rows),
          colorPos: rng(),
          alphaBias: 0.55 + rng() * 0.45,
          z: rng() * 8
        });
      }
    }
    return { starts, noiseCx: range(rng, 2, 8), noiseCy: range(rng, 2, 8) };
  },
  render(p, config, state, time) {
    const noiseFn = p.noise.bind(p);
    const scale = config.fieldScale / config.scale;
    const step = config.stepSize * config.scale;
    const margin = step * 2;
    p.noFill();
    p.strokeWeight(config.lineWeight);

    for (const start of state.starts) {
      let x = start.x;
      let y = start.y;
      for (let s = 0; s < config.steps; s++) {
        const n = loopNoise(
          noiseFn, time.phase, state.noiseCx, state.noiseCy, 1.5,
          x * scale, y * scale, start.z
        );
        const theta = n * TAU * config.curl;
        const nx = x + Math.cos(theta) * step;
        const ny = y + Math.sin(theta) * step;
        const fade = 1 - (s / config.steps) * config.fade;
        const alpha = config.opacity * fade * start.alphaBias;
        p.stroke(withAlpha(colorAt(config.palette, start.colorPos + (s / config.steps) * 0.25), alpha));
        p.line(x, y, nx, ny);
        x = nx;
        y = ny;
        if (x < -margin || x > config.width + margin || y < -margin || y > config.height + margin) break;
      }
    }
  }
};
