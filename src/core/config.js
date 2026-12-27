import { COMMON_PARAMS, GENERATOR_PARAMS, PRESET_ALIASES } from './schema.js';
import { PALETTES } from './palettes.js';

export class ConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ConfigError';
  }
}

export const QUALITY_PRESETS = { draft: 26, standard: 18, high: 12 };

function coerce(key, value, spec) {
  if (spec.type === 'boolean') {
    if (typeof value === 'boolean') return value;
    if (value === 'true' || value === '1' || value === 1) return true;
    if (value === 'false' || value === '0' || value === 0) return false;
    throw new ConfigError(`"${key}" debe ser booleano (true/false), recibido: ${JSON.stringify(value)}`);
  }
  if (spec.type === 'int' || spec.type === 'number') {
    const n = typeof value === 'number' ? value : Number(value);
    if (!Number.isFinite(n)) throw new ConfigError(`"${key}" debe ser numérico, recibido: ${JSON.stringify(value)}`);
    if (spec.type === 'int' && !Number.isInteger(n)) throw new ConfigError(`"${key}" debe ser entero, recibido: ${value}`);
    if (spec.min !== undefined && n < spec.min) throw new ConfigError(`"${key}" debe ser >= ${spec.min}, recibido: ${value}`);
    if (spec.max !== undefined && n > spec.max) throw new ConfigError(`"${key}" debe ser <= ${spec.max}, recibido: ${value}`);
    return n;
  }
  if (spec.type === 'enum') {
    const s = String(value);
    if (!spec.values.includes(s)) {
      throw new ConfigError(`"${key}" debe ser uno de [${spec.values.join(', ')}], recibido: ${value}`);
    }
    return s;
  }
  if (spec.type === 'color') {
    const s = String(value).trim();
    if (!/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) {
      throw new ConfigError(`"${key}" debe ser un color hexadecimal (#rrggbb), recibido: ${value}`);
    }
    return s.toLowerCase();
  }
  if (spec.type === 'palette') {
    if (typeof value === 'string') {
      const name = value.trim().toLowerCase();
      if (PALETTES[name]) return name;
    }
    const list = Array.isArray(value) ? value : String(value).split(',').map(s => s.trim());
    if (list.length < 1 || list.length > 8) {
      throw new ConfigError(`"${key}" debe tener entre 1 y 8 colores, recibido: ${JSON.stringify(value)}`);
    }
    return list.map((c, i) => coerce(`${key}[${i}]`, c, { type: 'color' }));
  }
  const s = String(value).trim();
  if (!s) throw new ConfigError(`"${key}" no puede estar vacío`);
  return s;
}

export function getSpecs(type) {
  return { ...COMMON_PARAMS, ...(GENERATOR_PARAMS[type] || {}) };
}

export function normalizeConfig(raw = {}, type) {
  const specs = getSpecs(type);
  const incoming = { ...raw };
  if (typeof incoming.quality === 'string' && QUALITY_PRESETS[incoming.quality] !== undefined) {
    incoming.quality = QUALITY_PRESETS[incoming.quality];
  }
  const result = {};
  for (const [key, spec] of Object.entries(specs)) {
    result[key] = incoming[key] === undefined ? spec.default : coerce(key, incoming[key], spec);
  }
  if (type) result.type = type;
  for (const key of Object.keys(raw)) {
    if (!(key in specs) && key !== 'type' && key !== 'preset' && key !== 'config') {
      throw new ConfigError(`Parámetro desconocido: "${key}"`);
    }
  }
  return result;
}

export function resolvePresetName(name) {
  return PRESET_ALIASES[name] || name;
}

export function stripCommon(raw) {
  const out = { ...raw };
  for (const key of Object.keys(out)) {
    if (key in COMMON_PARAMS) delete out[key];
  }
  return out;
}
