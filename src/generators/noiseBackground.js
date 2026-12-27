import { colorAt, getPalette, withAlpha } from '../core/palettes.js';
import { angle, loopNoise, TAU } from '../core/time.js';
import { range } from '../core/rng.js';

function rgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export default {
  name: 'noiseBackground',
  setup(p, config, rng) {
    const blobs = [];
    for (let i = 0; i < config.blobs; i++) {
      blobs.push({
        x: range(rng, 0.05, 0.95),
        y: range(rng, 0.05, 0.95),
        radius: range(rng, 0.2, 0.6) * Math.min(config.width, config.height),
        phase: rng() * TAU,
        colorPos: rng(),
        drift: range(rng, 0.03, 0.12)
      });
    }
    return {
      blobs,
      noiseCx: range(rng, 2, 8),
      noiseCy: range(rng, 2, 8),
      paletteRgb: (typeof config.palette === 'string' ? getPalette(config.palette) : config.palette).map(rgb)
    };
  },
  render(p, config, state, time) {
    const ctx = p.ctx;
    const w = config.width;
    const h = config.height;
    const a = angle(time);
    const rad = config.gradientAngle * Math.PI / 180;
    const shift = 0.14 * Math.sin(a);
    const dx = Math.cos(rad) * w * 0.5;
    const dy = Math.sin(rad) * h * 0.5;

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const grad = ctx.createLinearGradient(w / 2 - dx, h / 2 - dy, w / 2 + dx, h / 2 + dy);
    grad.addColorStop(0, withAlpha(colorAt(config.palette, shift), 1));
    grad.addColorStop(0.5, withAlpha(colorAt(config.palette, 0.5 + shift), 1));
    grad.addColorStop(1, withAlpha(colorAt(config.palette, 0.9 + shift), 1));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    for (const blob of state.blobs) {
      const bx = blob.x * w + Math.cos(a + blob.phase) * blob.drift * w * config.amplitude;
      const by = blob.y * h + Math.sin(a + blob.phase) * blob.drift * h * config.amplitude;
      const r = Math.max(1, blob.radius * (0.85 + 0.15 * Math.sin(a + blob.phase)) * config.scale);
      const color = colorAt(config.palette, blob.colorPos + 0.15 * Math.sin(a));
      const blobGrad = ctx.createRadialGradient(bx, by, 0, bx, by, r);
      blobGrad.addColorStop(0, withAlpha(color, Math.min(1, config.opacity * 0.45 * config.contrast)));
      blobGrad.addColorStop(1, withAlpha(color, 0));
      const x0 = Math.max(0, bx - r);
      const y0 = Math.max(0, by - r);
      const x1 = Math.min(w, bx + r);
      const y1 = Math.min(h, by + r);
      ctx.fillStyle = blobGrad;
      ctx.fillRect(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0));
    }

    if (config.texture > 0) {
      const noiseFn = p.noise.bind(p);
      const cs = config.cellSize;
      const cols = Math.ceil(w / cs);
      const rows = Math.ceil(h / cs);
      p.noStroke();
      for (let gy = 0; gy < rows; gy++) {
        for (let gx = 0; gx < cols; gx++) {
          const n = loopNoise(noiseFn, time.phase, state.noiseCx, state.noiseCy, 1.2,
            gx * 0.08, gy * 0.08, 3);
          const alpha = Math.max(0, n - 0.35)
            * config.texture * config.opacity * config.contrast * (0.4 + config.density);
          if (alpha < 0.01) continue;
          const colors = state.paletteRgb;
          const pos = n * (colors.length - 1);
          const i = Math.floor(pos);
          const c0 = colors[i];
          const c1 = colors[Math.min(colors.length - 1, i + 1)];
          const f = pos - i;
          const r = Math.round(c0[0] + (c1[0] - c0[0]) * f);
          const g = Math.round(c0[1] + (c1[1] - c0[1]) * f);
          const b = Math.round(c0[2] + (c1[2] - c0[2]) * f);
          p.fill(`rgba(${r}, ${g}, ${b}, ${Math.min(1, alpha).toFixed(3)})`);
          p.rect(gx * cs, gy * cs, cs, cs);
        }
      }
    }
    ctx.restore();
  }
};
