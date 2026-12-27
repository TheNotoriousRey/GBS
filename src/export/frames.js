import { mkdirSync, existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export function ensureDir(dir) {
  mkdirSync(dir, { recursive: true });
}

export function frameName(frame) {
  return `frame_${String(frame).padStart(6, '0')}.png`;
}

export function writeFramePng(dir, frame, buffer) {
  ensureDir(dir);
  writeFileSync(join(dir, frameName(frame)), buffer);
}

export function frameExists(dir, frame) {
  return existsSync(join(dir, frameName(frame)));
}

export function findResumeFrame(dir, total) {
  for (let frame = 0; frame < total; frame++) {
    if (!frameExists(dir, frame)) return frame;
  }
  return total;
}
