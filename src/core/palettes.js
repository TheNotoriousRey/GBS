export const PALETTES = {
  monochrome: ['#f2f0eb', '#c9c6be', '#8c8982', '#4a4845', '#222126'],
  'dark-minimal': ['#eae8e2', '#9b9891', '#5c5a56', '#36353a', '#1d1d22'],
  'light-minimal': ['#232329', '#54545c', '#8a8a90', '#b9b8b3', '#e5e2da'],
  soft: ['#e6d7c3', '#c9b6a4', '#9e9b91', '#7d8a8c', '#4e5d63'],
  abstract: ['#f2e9dc', '#e07a5f', '#81b29a', '#3d405b', '#22223b'],
  warm: ['#f4e4c1', '#e9b872', '#d97b66', '#a44a3f', '#4a2c2a'],
  cool: ['#e0f2f1', '#80cbc4', '#4db6ac', '#2b6b73', '#1a3a47']
};

export function getPalette(name) {
  const palette = PALETTES[name];
  if (!palette) {
    throw new Error(`Paleta desconocida: "${name}". Disponibles: ${Object.keys(PALETTES).join(', ')}`);
  }
  return palette;
}

function hexToRgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map(c => c + c).join('');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16)
  ];
}

export function colorAt(palette, t) {
  const colors = typeof palette === 'string' ? getPalette(palette) : palette;
  const wrapped = ((t % 1) + 1) % 1;
  const pos = wrapped * (colors.length - 1);
  const i = Math.floor(pos);
  if (i >= colors.length - 1) return colors[colors.length - 1];
  const frac = pos - i;
  const a = hexToRgb(colors[i]);
  const b = hexToRgb(colors[i + 1]);
  const mix = a.map((v, k) => Math.round(v + (b[k] - v) * frac));
  return `#${mix.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}

export function withAlpha(color, alpha) {
  const a = Math.min(1, Math.max(0, alpha));
  const [r, g, b] = hexToRgb(color);
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(4)})`;
}
