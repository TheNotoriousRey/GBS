import { colorAt, withAlpha } from '../core/palettes.js';
import { angle, loopNoise } from '../core/time.js';
import { range } from '../core/rng.js';

export default {
  name: 'waves',
  setup(p, config, rng) {
    return {
      offsets: Array.from({ length: config.lines }, () => ({
        phase: rng() * Math.PI * 2,
        colorPos: rng()
      })),
      noiseCenterX: range(rng, 2, 8),
      noiseCenterY: range(rng, 2, 8)
    };
  },
  render(p, config, state, time) {
    const { offsets, noiseCenterX, noiseCenterY } = state;
    const main = config.vertical ? config.height : config.width;
    const cross = config.vertical ? config.width : config.height;
    const step = Math.max(4, Math.round(main / 220));
    const baseY = cross / (config.lines + 1);
    const a = angle(time);
    const noiseFn = p.noise.bind(p);

    p.noFill();
    p.strokeWeight(config.lineWeight);

    for (let i = 0; i < config.lines; i++) {
      const meta = offsets[i];
      const color = colorAt(config.palette, meta.colorPos + 0.15 * Math.sin(a + meta.phase));
      p.stroke(withAlpha(color, config.opacity * (0.45 + 0.55 * (i / Math.max(1, config.lines - 1)))));

      p.beginShape();
      for (let u = 0; u <= main + step; u += step) {
        const norm = u / main;
        let disp = 0;
        for (let k = 0; k < config.layers; k++) {
          const weight = 1 / (k + 1);
          disp += Math.sin(
            Math.PI * 2 * (config.frequency * (k + 1) * norm + time.phase * time.cycles) +
            meta.phase + k * 1.3
          ) * weight;
        }
        disp /= Math.max(1, config.layers * 0.65);
        let value = baseY * (i + 1) + disp * config.waveHeight * config.amplitude * 0.5;

        if (config.noiseWarp > 0) {
          const n = loopNoise(
            noiseFn, time.phase, noiseCenterX, noiseCenterY, 1.5,
            norm * 1.2, i * 0.18, i * 0.11 + config.density * 0.5
          ) - 0.5;
          value += n * config.noiseWarp * config.waveHeight * config.amplitude;
        }
        const clamped = Math.max(-cross, Math.min(cross * 2, value));
        if (config.vertical) p.vertex(clamped, u);
        else p.vertex(u, clamped);
      }
      p.endShape();
    }
  }
};
