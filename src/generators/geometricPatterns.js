import { colorAt, withAlpha } from '../core/palettes.js';
import { angle, TAU } from '../core/time.js';
import { range } from '../core/rng.js';

function sidesFor(shape, configured) {
  if (shape === 'triangle') return 3;
  if (shape === 'square') return 4;
  if (shape === 'hexagon') return 6;
  return configured;
}

export default {
  name: 'geometricPatterns',
  setup(p, config, rng) {
    const tileW = config.width / config.tilesX;
    const tileH = config.height / config.tilesY;
    const tiles = [];
    for (let r = 0; r < config.tilesY; r++) {
      for (let c = 0; c < config.tilesX; c++) {
        tiles.push({
          x: (c + 0.5) * tileW,
          y: (r + 0.5) * tileH,
          phase: rng() * TAU,
          colorPos: rng(),
          sizeBias: 0.7 + rng() * 0.3,
          angleBias: range(rng, 0, TAU / Math.max(1, config.symmetry))
        });
      }
    }
    return { tiles, baseRadius: Math.min(tileW, tileH) * 0.46 };
  },
  render(p, config, state, time) {
    const a = angle(time);
    const turns = Math.max(1, Math.round(config.rotationSpeed));
    const rotation = config.loop
      ? TAU * turns * time.phase
      : a * turns;
    const sides = sidesFor(config.shape, config.sides);
    const step = TAU / config.symmetry;

    for (const tile of state.tiles) {
      const osc = 0.5 + 0.5 * Math.sin(a + tile.phase);
      const radius = state.baseRadius
        * tile.sizeBias
        * config.scale
        * (1 - config.sizeVariation + config.sizeVariation * osc);
      const color = colorAt(config.palette, tile.colorPos + osc * 0.12);
      const alpha = config.opacity * (0.35 + 0.65 * osc);

      if (config.fillCells) p.fill(withAlpha(color, alpha * 0.25));
      else p.noFill();
      p.stroke(withAlpha(color, alpha));
      p.strokeWeight(config.lineWeight);

      for (let s = 0; s < config.symmetry; s++) {
        const cx = tile.x + Math.cos(rotation + s * step + tile.angleBias) * radius * 0.22;
        const cy = tile.y + Math.sin(rotation + s * step + tile.angleBias) * radius * 0.22;
        p.beginShape();
        for (let k = 0; k < sides; k++) {
          const theta = rotation + s * step + tile.angleBias + (k / sides) * TAU;
          p.vertex(cx + Math.cos(theta) * radius * 0.72, cy + Math.sin(theta) * radius * 0.72);
        }
        p.endShape(true);
      }
    }
  }
};
