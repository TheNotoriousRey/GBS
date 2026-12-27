import { spawn, spawnSync } from 'node:child_process';
import { unlinkSync, existsSync } from 'node:fs';

export class ExportError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ExportError';
  }
}

export function checkTools() {
  for (const tool of ['ffmpeg', 'ffprobe']) {
    const res = spawnSync(tool, ['-version'], { stdio: 'ignore' });
    if (res.error || res.status !== 0) {
      throw new ExportError(`No se encontró ${tool}. Instálalo y añádelo al PATH.`);
    }
  }
}

function inputArgs(config) {
  if (config.intermediate === 'png') {
    return ['-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(config.fps), '-i', 'pipe:0'];
  }
  return [
    '-f', 'rawvideo', '-pix_fmt', 'rgba',
    '-s', `${config.width}x${config.height}`,
    '-framerate', String(config.fps), '-i', 'pipe:0'
  ];
}

function outputArgs(config, outPath) {
  if (config.format === 'gif') {
    return [
      '-filter_complex', '[0:v]split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse',
      ...(config.loop ? ['-loop', '0'] : []),
      outPath
    ];
  }
  const preset = config.quality <= 14 ? 'slow' : config.quality >= 24 ? 'veryfast' : 'medium';
  return [
    '-c:v', 'libx264', '-preset', preset, '-crf', String(config.quality),
    '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', outPath
  ];
}

export function buildFfmpegArgs(config, outPath) {
  return ['-y', ...inputArgs(config), ...outputArgs(config, outPath)];
}

async function writeChunk(stream, buffer) {
  if (stream.write(buffer)) return;
  await new Promise((resolve, reject) => {
    const onDrain = () => { cleanup(); resolve(); };
    const onError = err => { cleanup(); reject(err); };
    const cleanup = () => {
      stream.off('drain', onDrain);
      stream.off('error', onError);
    };
    stream.once('drain', onDrain);
    stream.once('error', onError);
  });
}

export async function encodeStream(config, frames, outPath) {
  const args = buildFfmpegArgs(config, outPath);
  const ff = spawn('ffmpeg', args, { stdio: ['pipe', 'ignore', 'pipe'] });
  let stderr = '';
  ff.stderr.on('data', chunk => {
    stderr = (stderr + chunk.toString()).slice(-6000);
  });
  ff.stdin.on('error', () => {});

  const finished = new Promise((resolve, reject) => {
    ff.on('error', reject);
    ff.on('close', code => {
      if (code === 0) resolve();
      else reject(new ExportError(`FFmpeg falló (código ${code}): ${stderr.trim().slice(-1200)}`));
    });
  });
  finished.catch(() => {});

  try {
    for await (const { buffer } of frames) {
      if (ff.exitCode !== null || ff.stdin.destroyed) {
        throw new ExportError(`FFmpeg terminó antes de tiempo: ${stderr.trim().slice(-1200)}`);
      }
      await writeChunk(ff.stdin, buffer);
    }
    ff.stdin.end();
    await finished;
  } catch (err) {
    ff.stdin.destroy();
    ff.kill('SIGKILL');
    if (existsSync(outPath)) unlinkSync(outPath);
    throw err instanceof ExportError ? err : new ExportError(String(err.message));
  }
  return probeVideo(outPath);
}

export function probeVideo(path) {
  const res = spawnSync('ffprobe', [
    '-v', 'error', '-print_format', 'json',
    '-show_streams', '-show_format', path
  ], { encoding: 'utf8' });
  if (res.error || res.status !== 0) {
    throw new ExportError(`No se pudo inspeccionar ${path}: ${res.stderr || res.error}`);
  }
  const info = JSON.parse(res.stdout);
  const stream = info.streams?.find(s => s.codec_type === 'video') || {};
  return {
    codec: stream.codec_name,
    width: stream.width,
    height: stream.height,
    fps: stream.r_frame_rate,
    nbFrames: stream.nb_frames ? Number(stream.nb_frames) : undefined,
    duration: info.format?.duration ? Number(info.format.duration) : undefined
  };
}
