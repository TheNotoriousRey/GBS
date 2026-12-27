import { colorAt, withAlpha } from '../core/palettes.js';
import { angle, loopNoise, TAU } from '../core/time.js';
import { range } from '../core/rng.js';

function wrap(v) {
  return ((v % 1) + 1) % 1;
}

function positionAt(item, config, state, time, noiseFn, offset = 0) {
  const a = TAU * (time.cycles * time.phase + offset);
  const o = item.orbit * config.amplitude;
  const drift = config.noiseDrift * o * 1.4;
  const wrappedPhase = wrap(time.phase + offset);
  const nx = loopNoise(noiseFn, wrappedPhase, state.noiseCx, state.noiseCy, 1.2,
    item.x * 0.003, item.y * 0.003, item.noiseZ) - 0.5;
  const ny = loopNoise(noiseFn, wrappedPhase, state.noiseCx, state.noiseCy, 1.2,
    item.x * 0.003, item.y * 0.003, item.noiseZ + 17) - 0.5;
  const pull = config.attraction * o * (0.5 + 0.5 * Math.sin(a + item.phase));
  return [
    item.x + Math.cos(a * item.freq + item.orbitPhase) * o + item.nx * pull + nx * drift,
    item.y + Math.sin(a * item.freq + item.orbitPhase) * o + item.ny * pull + ny * drift
  ];
}

export default {
  name: 'particles',
  setup(p, config, rng) {
    const count = Math.max(1, Math.round(config.count * (0.35 + config.density * 0.65)));
    const items = [];
    for (let i = 0; i < count; i++) {
      const x = range(rng, 0, config.width);
      const y = range(rng, 0, config.height);
      const dx = config.width / 2 - x;
      const dy = config.height / 2 - y;
      const len = Math.hypot(dx, dy) || 1;
      items.push({
        x,
        y,
        nx: dx / len,
        ny: dy / len,
        phase: rng() * TAU,
        orbitPhase: rng() * TAU,
        freq: 1 + Math.floor(rng() * 3),
        orbit: (config.orbit / 40) * (0.4 + rng() * 1.2),
        radius: config.particleSize * (0.4 + rng() * 1.2) * config.scale,
        colorPos: rng(),
        noiseZ: rng() * 12
      });
    }
    return {
      items,
      noiseCx: range(rng, 2, 8),
      noiseCy: range(rng, 2, 8)
    };
  },
  render(p, config, state, time) {
    const noiseFn = p.noise.bind(p);
    const a = angle(time);
    const positions = state.items.map(item => positionAt(item, config, state, time, noiseFn));
    const connect = config.connectDistance > 0 && state.items.length <= 240;
    const connectSq = config.connectDistance * config.connectDistance * config.scale * config.scale;

    if (connect) {
      p.strokeWeight(Math.max(0.5, config.particleSize * 0.25));
      for (let i = 0; i < positions.length; i++) {
        for (let j = i + 1; j < positions.length; j++) {
          const dx = positions[i][0] - positions[j][0];
          const dy = positions[i][1] - positions[j][1];
          const d2 = dx * dx + dy * dy;
          if (d2 < connectSq) {
            const alpha = config.opacity * 0.35 * (1 - Math.sqrt(d2 / connectSq));
            p.stroke(withAlpha(colorAt(config.palette, state.items[i].colorPos), alpha));
            p.line(positions[i][0], positions[i][1], positions[j][0], positions[j][1]);
          }
        }
      }
    }

    for (let i = 0; i < state.items.length; i++) {
      const item = state.items[i];
      const color = colorAt(config.palette, item.colorPos + 0.12 * Math.sin(a + item.phase));
      const alpha = config.opacity * (0.45 + 0.55 * (0.5 + 0.5 * Math.sin(a + item.phase)));

      if (config.trail > 0) {
        const delta = 0.025 / Math.max(1, time.cycles);
        p.noFill();
        p.strokeWeight(Math.max(0.5, item.radius * 0.35));
        p.stroke(withAlpha(color, alpha * 0.45));
        p.beginShape();
        for (let k = config.trail; k >= 0; k--) {
          const pos = k === 0
            ? positions[i]
            : positionAt(item, config, state, time, noiseFn, -k * delta);
          p.vertex(pos[0], pos[1]);
        }
        p.endShape();
      }

      p.noStroke();
      p.fill(withAlpha(color, alpha));
      p.circle(positions[i][0], positions[i][1], item.radius * 2);
    }
  }
};
