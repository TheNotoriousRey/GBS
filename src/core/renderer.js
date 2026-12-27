import { createCanvas } from '@napi-rs/canvas';
import { P5Lite } from './p5lite.js';

export function createRenderer(config, seed) {
  const canvas = createCanvas(config.width, config.height);
  const ctx = canvas.getContext('2d');
  const p = new P5Lite(ctx, config.width, config.height, seed);

  return {
    canvas,
    ctx,
    p,
    frameBuffer(intermediate = 'raw') {
      if (intermediate === 'png') {
        return canvas.toBuffer('image/png', { compressionLevel: 1 });
      }
      return Buffer.from(canvas.data());
    },
    close() {}
  };
}
