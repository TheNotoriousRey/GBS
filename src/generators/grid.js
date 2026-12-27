import { colorAt, withAlpha } from '../core/palettes.js';
import { angle, loopNoise, TAU } from '../core/time.js';

export default {
  name: 'grid',
  setup(p, config, rng) {
    const cols = config.columns;
    const rows = config.rows;
    const cellW = config.width / cols;
    const cellH = config.height / rows;
    const gap = Math.min(config.spacing, cellW * 0.45, cellH * 0.45);
    const cells = [];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push({
          c,
          r,
          active: rng() < 0.2 + config.density * 0.8,
          phase: rng() * TAU,
          colorPos: rng(),
          sizeBias: 0.6 + rng() * 0.4
        });
      }
    }
    return { cols, rows, cellW, cellH, gap, cells, driftPhase: rng() * TAU };
  },
  render(p, config, state, time) {
    const { cols, rows, cellW, cellH, gap, cells, driftPhase } = state;
    const a = angle(time);
    const driftX = Math.sin(a + driftPhase) * config.driftSpeed * cellW * 0.25 * config.amplitude;
    const driftY = Math.cos(a + driftPhase) * config.driftSpeed * cellH * 0.25 * config.amplitude;

    p.push();
    p.translate(driftX, driftY);

    if (config.lineWeight > 0) {
      p.stroke(withAlpha(colorAt(config.palette, 0.3), config.opacity * 0.28));
      p.strokeWeight(config.lineWeight);
      for (let c = 0; c <= cols; c++) {
        const x = c * cellW - gap / 2;
        p.line(x, -cellH, x, config.height + cellH);
      }
      for (let r = 0; r <= rows; r++) {
        const y = r * cellH - gap / 2;
        p.line(-cellW, y, config.width + cellW, y);
      }
    }

    p.noStroke();
    const baseW = Math.max(0, cellW - gap);
    const baseH = Math.max(0, cellH - gap);
    const useSize = config.cellMode === 'size' || config.cellMode === 'both';

    for (const cell of cells) {
      if (!cell.active) continue;
      const osc = 0.5 + 0.5 * Math.sin(a + cell.phase);
      const sizeFactor = useSize
        ? 1 - config.sizeVariation + config.sizeVariation * osc
        : 1;
      const alpha = config.opacity * (useSize ? 0.35 + 0.65 * osc : 0.12 + 0.88 * osc);
      const w = baseW * sizeFactor * cell.sizeBias * config.scale;
      const h = baseH * sizeFactor * cell.sizeBias * config.scale;
      let x = cell.c * cellW + (cellW - w) / 2;
      let y = cell.r * cellH + (cellH - h) / 2;

      if (config.warp > 0) {
        const nx = loopNoise(p.noise.bind(p), time.phase, 5, 5, 2, cell.c * 0.22, cell.r * 0.22, 1) - 0.5;
        const ny = loopNoise(p.noise.bind(p), time.phase, 17, 17, 2, cell.c * 0.22, cell.r * 0.22, 9) - 0.5;
        x += nx * config.warp * cellW * config.amplitude * 2;
        y += ny * config.warp * cellH * config.amplitude * 2;
      }

      p.fill(withAlpha(colorAt(config.palette, cell.colorPos + osc * 0.1), alpha));
      p.rect(x, y, w, h);
    }
    p.pop();
  }
};
