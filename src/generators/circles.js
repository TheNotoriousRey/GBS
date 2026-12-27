import { colorAt, withAlpha } from '../core/palettes.js';
import { angle, TAU } from '../core/time.js';
import { range } from '../core/rng.js';

export default {
  name: 'circles',
  setup(p, config, rng) {
    const cx = config.width / 2;
    const cy = config.height / 2;
    const items = [];

    if (config.distribution === 'concentric') {
      const maxRadius = Math.min(config.width, config.height) * 0.48 * config.scale;
      for (let i = 0; i < config.rings; i++) {
        items.push({
          radius: maxRadius * ((i + 1) / config.rings),
          phase: rng() * TAU,
          colorPos: i / Math.max(1, config.rings - 1),
          segments: Math.max(2, Math.min(12, Math.round(config.count / 2))),
          arcSpan: range(rng, 0.35, 0.9)
        });
      }
    } else if (config.distribution === 'grid') {
      const cols = Math.max(2, Math.ceil(Math.sqrt(config.count * config.width / config.height)));
      const rows = Math.max(1, Math.ceil(config.count / cols));
      const stepX = config.width / (cols + 1);
      const stepY = config.height / (rows + 1);
      for (let r = 1; r <= rows; r++) {
        for (let c = 1; c <= cols; c++) {
          if (items.length >= config.count) break;
          items.push({
            x: c * stepX,
            y: r * stepY,
            radius: Math.min(stepX, stepY) * 0.45 * config.scale,
            phase: rng() * TAU,
            colorPos: rng()
          });
        }
      }
    } else {
      for (let i = 0; i < config.count; i++) {
        items.push({
          x: range(rng, config.width * 0.08, config.width * 0.92),
          y: range(rng, config.height * 0.08, config.height * 0.92),
          radius: range(rng, config.minRadius, config.minRadius * 4) * config.scale * (0.4 + config.density),
          phase: rng() * TAU,
          colorPos: rng()
        });
      }
    }
    return { cx, cy, items, baseRotation: rng() * TAU };
  },
  render(p, config, state, time) {
    const { cx, cy, items, baseRotation } = state;
    const a = angle(time);
    const turns = Math.max(1, Math.round(config.rotation));
    const rotation = config.loop
      ? TAU * turns * time.phase + baseRotation
      : a * turns + baseRotation;
    p.push();
    if (config.distribution === 'concentric') {
      p.translate(cx, cy);
      p.rotate(rotation);
      for (const item of items) {
        const osc = 0.5 + 0.5 * Math.sin(a + item.phase);
        const r = Math.max(2, item.radius * (1 + config.pulse * config.amplitude * (osc - 0.5)));
        const color = withAlpha(colorAt(config.palette, item.colorPos), config.opacity * (0.35 + 0.65 * osc));
        if (config.fillCells) {
          p.noStroke();
          p.fill(withAlpha(colorAt(config.palette, item.colorPos + 0.2), config.opacity * 0.08 * osc));
          p.circle(0, 0, r * 2);
        }
        p.noFill();
        p.stroke(color);
        p.strokeWeight(config.strokeWeight);
        const span = TAU * item.arcSpan / item.segments;
        for (let s = 0; s < item.segments; s++) {
          const start = s * (TAU / item.segments) + rotation * (s % 2 ? 1 : -1);
          p.arc(0, 0, r * 2, r * 2, start, start + span);
        }
      }
    } else {
      for (const item of items) {
        const osc = 0.5 + 0.5 * Math.sin(a + item.phase);
        const r = Math.max(2, item.radius * (1 + config.pulse * config.amplitude * (osc - 0.5)) * 0.5 + config.minRadius * 0.25);
        const color = colorAt(config.palette, item.colorPos + osc * 0.15);
        if (config.fillCells) {
          p.fill(withAlpha(color, config.opacity * 0.25 * osc));
          p.noStroke();
        } else {
          p.noFill();
          p.stroke(withAlpha(color, config.opacity * (0.3 + 0.7 * osc)));
          p.strokeWeight(config.strokeWeight);
        }
        p.circle(item.x, item.y, r * 2);
      }
    }
    p.pop();
  }
};
