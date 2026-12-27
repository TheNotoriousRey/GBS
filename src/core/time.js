export const TAU = Math.PI * 2;

export function createTime(frame, totalFrames, config) {
  const phase = totalFrames > 0 ? frame / totalFrames : 0;
  return {
    frame,
    totalFrames,
    fps: config.fps,
    t: frame / config.fps,
    phase,
    loop: config.loop,
    cycles: config.loop ? Math.max(1, Math.round(config.speed)) : config.speed
  };
}

export function angle(time, cycles = 1, offset = 0) {
  return TAU * (time.cycles * cycles * time.phase) + offset;
}

export function loopNoise(noise, phase, cx, cy, radius, x = 0, y = 0, z = 0) {
  const a = TAU * phase;
  return noise(
    cx + radius * Math.cos(a) + x,
    cy + radius * Math.sin(a) + y,
    z
  );
}
