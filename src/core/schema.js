export const COMMON_PARAMS = {
  width: { type: 'int', default: 1920, min: 16, max: 7680 },
  height: { type: 'int', default: 1080, min: 16, max: 7680 },
  fps: { type: 'int', default: 30, min: 1, max: 120 },
  duration: { type: 'number', default: 5, min: 0.1, max: 600 },
  seed: { type: 'int', default: 48291, min: 0, max: 4294967295 },
  backgroundColor: { type: 'color', default: '#0d0d12' },
  palette: { type: 'palette', default: 'monochrome' },
  speed: { type: 'number', default: 1, min: 0, max: 16 },
  density: { type: 'number', default: 0.5, min: 0, max: 1 },
  scale: { type: 'number', default: 1, min: 0.1, max: 10 },
  opacity: { type: 'number', default: 0.85, min: 0, max: 1 },
  amplitude: { type: 'number', default: 1, min: 0, max: 10 },
  loop: { type: 'boolean', default: true },
  format: { type: 'enum', default: 'mp4', values: ['mp4', 'gif', 'png'] },
  quality: { type: 'int', default: 18, min: 0, max: 51 },
  output: { type: 'string', default: 'output' },
  index: { type: 'int', default: 1, min: 1, max: 9999 },
  intermediate: { type: 'enum', default: 'raw', values: ['raw', 'png'] },
  pngSequence: { type: 'boolean', default: false }
};

export const GENERATOR_PARAMS = {
  grid: {
    columns: { type: 'int', default: 16, min: 2, max: 128 },
    rows: { type: 'int', default: 9, min: 2, max: 128 },
    spacing: { type: 'number', default: 6, min: 0, max: 200 },
    lineWeight: { type: 'number', default: 1.5, min: 0, max: 20 },
    sizeVariation: { type: 'number', default: 0.35, min: 0, max: 1 },
    driftSpeed: { type: 'number', default: 1, min: 0, max: 8 },
    cellMode: { type: 'enum', default: 'opacity', values: ['opacity', 'size', 'both'] },
    warp: { type: 'number', default: 0, min: 0, max: 1 }
  },
  circles: {
    count: { type: 'int', default: 10, min: 1, max: 100 },
    rings: { type: 'int', default: 5, min: 1, max: 30 },
    distribution: { type: 'enum', default: 'concentric', values: ['concentric', 'grid', 'random'] },
    pulse: { type: 'number', default: 0.3, min: 0, max: 1 },
    rotation: { type: 'number', default: 1, min: 0, max: 8 },
    minRadius: { type: 'number', default: 24, min: 1, max: 1000 },
    strokeWeight: { type: 'number', default: 1.5, min: 0, max: 30 },
    fillCells: { type: 'boolean', default: false }
  },
  waves: {
    lines: { type: 'int', default: 26, min: 1, max: 120 },
    layers: { type: 'int', default: 2, min: 1, max: 6 },
    frequency: { type: 'number', default: 2, min: 0.1, max: 16 },
    waveHeight: { type: 'number', default: 60, min: 0, max: 1000 },
    phaseSpeed: { type: 'number', default: 1, min: 0, max: 8 },
    noiseWarp: { type: 'number', default: 0.25, min: 0, max: 1 },
    lineWeight: { type: 'number', default: 1.5, min: 0.1, max: 20 },
    vertical: { type: 'boolean', default: false }
  },
  particles: {
    count: { type: 'int', default: 120, min: 1, max: 800 },
    particleSize: { type: 'number', default: 3, min: 0.5, max: 40 },
    orbit: { type: 'number', default: 40, min: 0, max: 600 },
    trail: { type: 'int', default: 0, min: 0, max: 32 },
    attraction: { type: 'number', default: 0.15, min: -1, max: 1 },
    noiseDrift: { type: 'number', default: 0.3, min: 0, max: 1 },
    connectDistance: { type: 'number', default: 0, min: 0, max: 300 }
  },
  flowField: {
    streamlines: { type: 'int', default: 70, min: 1, max: 400 },
    steps: { type: 'int', default: 36, min: 2, max: 150 },
    stepSize: { type: 'number', default: 9, min: 1, max: 60 },
    fieldScale: { type: 'number', default: 0.0025, min: 0.0002, max: 0.02 },
    curl: { type: 'number', default: 1.6, min: 0, max: 4 },
    lineWeight: { type: 'number', default: 1.2, min: 0.1, max: 12 },
    fade: { type: 'number', default: 0.6, min: 0, max: 1 }
  },
  geometricPatterns: {
    shape: { type: 'enum', default: 'triangle', values: ['triangle', 'square', 'hexagon', 'polygon'] },
    sides: { type: 'int', default: 6, min: 3, max: 16 },
    tilesX: { type: 'int', default: 8, min: 1, max: 32 },
    tilesY: { type: 'int', default: 5, min: 1, max: 32 },
    symmetry: { type: 'int', default: 2, min: 1, max: 8 },
    rotationSpeed: { type: 'number', default: 1, min: 0, max: 8 },
    sizeVariation: { type: 'number', default: 0.35, min: 0, max: 1 },
    lineWeight: { type: 'number', default: 1.4, min: 0, max: 12 },
    fillCells: { type: 'boolean', default: false }
  },
  noiseBackground: {
    cellSize: { type: 'int', default: 24, min: 4, max: 160 },
    texture: { type: 'number', default: 0.5, min: 0, max: 1 },
    blobs: { type: 'int', default: 6, min: 0, max: 24 },
    gradientAngle: { type: 'number', default: 45, min: 0, max: 360 },
    contrast: { type: 'number', default: 1, min: 0.2, max: 3 }
  }
};

export const RESOLUTION_PROFILES = {
  '1080p': { width: 1920, height: 1080 },
  vertical: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  '720p': { width: 1280, height: 720 }
};

export const PRESET_ALIASES = {
  minimal: 'minimal-monochrome'
};
