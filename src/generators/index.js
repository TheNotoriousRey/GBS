import grid from './grid.js';
import circles from './circles.js';
import waves from './waves.js';
import particles from './particles.js';
import flowField from './flowField.js';
import geometricPatterns from './geometricPatterns.js';
import noiseBackground from './noiseBackground.js';

export const GENERATORS = {
  grid,
  circles,
  waves,
  particles,
  flowField,
  geometricPatterns,
  noiseBackground
};

export function getGenerator(name) {
  const generator = GENERATORS[name];
  if (!generator) {
    throw new Error(`Generador desconocido: "${name}". Disponibles: ${Object.keys(GENERATORS).join(', ')}`);
  }
  return generator;
}
