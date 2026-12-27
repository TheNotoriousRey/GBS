import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { resolveJob, runGenerate } from '../src/runner.js';
import { runBatch } from '../src/batch.js';
import { probeVideo } from '../src/export/ffmpeg.js';

const dir = mkdtempSync(join(tmpdir(), 'gbs-test-'));

test.after(() => rmSync(dir, { recursive: true, force: true }));

test('exporta MP4 reproducible con sidecar y permite reproducirlo con --config', async () => {
  const config = resolveJob({
    type: 'grid', seed: 12345, width: 320, height: 180, fps: 10, duration: 1, output: dir
  });
  await runGenerate(config);
  const video = join(dir, 'grid_001_seed_12345.mp4');
  const sidecar = join(dir, 'grid_001_seed_12345.json');
  const info = probeVideo(video);
  assert.equal(info.codec, 'h264');
  assert.equal(info.width, 320);
  assert.equal(info.height, 180);
  assert.equal(info.nbFrames, 10);
  assert.equal(info.duration, 1);
  const saved = JSON.parse(readFileSync(sidecar, 'utf8'));
  assert.equal(saved.generator, 'grid');
  assert.equal(saved.config.seed, 12345);
  assert.equal(saved.config.palette, 'monochrome');
  const replay = resolveJob(saved.config);
  assert.deepEqual(replay, saved.config);
});

test('exporta secuencia PNG y GIF', async () => {
  const pngConfig = resolveJob({
    type: 'waves', seed: 4242, width: 160, height: 90, fps: 5, duration: 1,
    format: 'png', output: join(dir, 'png')
  });
  await runGenerate(pngConfig);
  const frames = readdirSync(join(dir, 'png', 'waves_001_seed_4242'));
  assert.equal(frames.filter(f => f.endsWith('.png')).length, 5);

  const gifConfig = resolveJob({
    type: 'circles', seed: 67890, width: 160, height: 90, fps: 5, duration: 1,
    format: 'gif', output: dir
  });
  await runGenerate(gifConfig);
  const info = probeVideo(join(dir, 'circles_001_seed_67890.gif'));
  assert.equal(info.codec, 'gif');
});

test('exporta MP4 de los generadores de la Fase 2', async () => {
  for (const type of ['particles', 'flowField', 'geometricPatterns', 'noiseBackground']) {
    const config = resolveJob({
      type, seed: 4321, width: 160, height: 90, fps: 5, duration: 1,
      palette: ['#e63946', '#f2f0eb', '#222126'],
      output: join(dir, 'fase2')
    });
    await runGenerate(config);
    const info = probeVideo(join(dir, 'fase2', `${type.toLowerCase()}_001_seed_4321.mp4`));
    assert.equal(info.codec, 'h264');
    assert.equal(info.nbFrames, 5);
  }
});

test('el lote continúa tras un trabajo con error', async () => {
  const jobsFile = join(dir, 'mixed-jobs.json');
  const { writeFileSync } = await import('node:fs');
  writeFileSync(jobsFile, JSON.stringify([
    { type: 'noExiste', seed: 1, width: 160, height: 90, fps: 5, duration: 1, output: dir },
    { type: 'grid', seed: 2, width: 160, height: 90, fps: 5, duration: 1, output: dir }
  ]));
  const summary = await runBatch({ jobs: jobsFile });
  assert.equal(summary.ok, 1);
  assert.equal(summary.failed, 1);
  assert.equal(probeVideo(join(dir, 'grid_002_seed_2.mp4')).nbFrames, 5);
});
