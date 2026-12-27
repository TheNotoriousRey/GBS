import { randomInt } from 'node:crypto';
import { ConfigError } from './core/config.js';
import { loadJson, resolveJob, runGenerate } from './runner.js';

export async function runBatch(flags) {
  const inputs = [];

  if (flags.jobs) {
    const data = loadJson(flags.jobs);
    if (!Array.isArray(data) || data.length === 0) {
      throw new ConfigError(`"${flags.jobs}" debe contener un array no vacío de trabajos`);
    }
    data.forEach((job, i) => inputs.push({ overrides: { index: i + 1 }, fileJob: job }));
  } else {
    const count = Number(flags.count);
    if (!Number.isInteger(count) || count < 1) {
      throw new ConfigError('batch requiere --count <N> o --jobs <archivo.json>');
    }
    const rawPalettes = flags.palettes || flags.palette;
    const palettes = rawPalettes
      ? (String(rawPalettes).includes('#')
        ? [String(rawPalettes)]
        : String(rawPalettes).split(',').map(s => s.trim()))
      : [null];
    const baseSeed = flags.seed !== undefined ? Number(flags.seed) : randomInt(1, 1000000000);
    for (let i = 0; i < count; i++) {
      const overrides = { ...flags, seed: baseSeed + i, index: i + 1 };
      delete overrides.count;
      delete overrides.palettes;
      delete overrides.resume;
      if (palettes[i % palettes.length]) overrides.palette = palettes[i % palettes.length];
      inputs.push({ overrides, fileJob: {} });
    }
  }

  let ok = 0;
  let failed = 0;
  for (let i = 0; i < inputs.length; i++) {
    try {
      const config = resolveJob(inputs[i].overrides, inputs[i].fileJob);
      console.log(`[${i + 1}/${inputs.length}] type=${config.type} seed=${config.seed}`);
      await runGenerate(config, { resume: Boolean(flags.resume) });
      ok++;
    } catch (err) {
      failed++;
      console.error(`[${i + 1}/${inputs.length}] Error: ${err.message}`);
    }
  }
  if (failed > 0) console.error(`Lote terminado: ${ok} correctos, ${failed} con error`);
  return { ok, failed };
}
