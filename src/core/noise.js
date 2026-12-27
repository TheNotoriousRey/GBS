import { mulberry32 } from './rng.js';

const GRAD3 = [
  [1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0],
  [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1]
];

function fade(t) {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a, b, t) {
  return a + t * (b - a);
}

function grad(hash, x, y, z) {
  const g = GRAD3[hash % 12];
  return g[0] * x + g[1] * y + g[2] * z;
}

export class Noise {
  constructor(seed = 0) {
    this.noiseSeed(seed);
  }

  noiseSeed(seed) {
    const rng = mulberry32(seed >>> 0);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    this.perm = new Uint8Array(512);
    for (let i = 0; i < 512; i++) this.perm[i] = p[i & 255];
  }

  noise(x, y = 0, z = 0) {
    const X = Math.floor(x) & 255;
    const Y = Math.floor(y) & 255;
    const Z = Math.floor(z) & 255;
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);
    const zf = z - Math.floor(z);
    const u = fade(xf);
    const v = fade(yf);
    const w = fade(zf);
    const perm = this.perm;

    const A = perm[X] + Y;
    const AA = perm[A & 255] + Z;
    const AB = perm[(A + 1) & 255] + Z;
    const B = perm[(X + 1) & 255] + Y;
    const BA = perm[B & 255] + Z;
    const BB = perm[(B + 1) & 255] + Z;

    const x1 = lerp(
      grad(perm[AA & 255], xf, yf, zf),
      grad(perm[BA & 255], xf - 1, yf, zf),
      u
    );
    const x2 = lerp(
      grad(perm[AB & 255], xf, yf - 1, zf),
      grad(perm[BB & 255], xf - 1, yf - 1, zf),
      u
    );
    const y1 = lerp(x1, x2, v);

    const x3 = lerp(
      grad(perm[(AA + 1) & 255], xf, yf, zf - 1),
      grad(perm[(BA + 1) & 255], xf - 1, yf, zf - 1),
      u
    );
    const x4 = lerp(
      grad(perm[(AB + 1) & 255], xf, yf - 1, zf - 1),
      grad(perm[(BB + 1) & 255], xf - 1, yf - 1, zf - 1),
      u
    );
    const y2 = lerp(x3, x4, v);

    return Math.min(1, Math.max(0, 0.5 + 0.5 * lerp(y1, y2, w)));
  }
}
