import { mulberry32 } from './rng.js';
import { Noise } from './noise.js';
import { withAlpha } from './palettes.js';

function resolveColor(color, alpha) {
  if (alpha !== undefined) return withAlpha(color, alpha);
  return color;
}

export class P5Lite {
  constructor(ctx, width, height, seed = 0) {
    this.ctx = ctx;
    this.width = width;
    this.height = height;
    this._fill = '#ffffff';
    this._stroke = '#000000';
    this._doFill = true;
    this._doStroke = true;
    this._lineWidth = 1;
    this._vertices = null;
    this._styleStack = [];
    this._rng = mulberry32(seed >>> 0);
    this._noise = new Noise(seed);
  }

  randomSeed(seed) {
    this._rng = mulberry32(seed >>> 0);
  }

  noiseSeed(seed) {
    this._noise.noiseSeed(seed);
  }

  random(min = 0, max = 1) {
    if (max === undefined && Array.isArray(min)) {
      return min[Math.floor(this._rng() * min.length) % min.length];
    }
    if (max === undefined) return this._rng();
    return min + (max - min) * this._rng();
  }

  noise(x, y = 0, z = 0) {
    return this._noise.noise(x, y, z);
  }

  background(color) {
    const ctx = this.ctx;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, this.width, this.height);
    ctx.restore();
  }

  fill(color, alpha) {
    this._fill = resolveColor(color, alpha);
    this._doFill = true;
  }

  noFill() {
    this._doFill = false;
  }

  stroke(color, alpha) {
    this._stroke = resolveColor(color, alpha);
    this._doStroke = true;
  }

  noStroke() {
    this._doStroke = false;
  }

  strokeWeight(weight) {
    this._lineWidth = weight;
  }

  push() {
    this.ctx.save();
    this._styleStack.push({
      fill: this._fill,
      stroke: this._stroke,
      doFill: this._doFill,
      doStroke: this._doStroke,
      lineWidth: this._lineWidth
    });
  }

  pop() {
    const s = this._styleStack.pop();
    if (s) {
      this._fill = s.fill;
      this._stroke = s.stroke;
      this._doFill = s.doFill;
      this._doStroke = s.doStroke;
      this._lineWidth = s.lineWidth;
    }
    this.ctx.restore();
  }

  translate(x, y) {
    this.ctx.translate(x, y);
  }

  rotate(angle) {
    this.ctx.rotate(angle);
  }

  scale(x, y = x) {
    this.ctx.scale(x, y);
  }

  _applyStyle() {
    const ctx = this.ctx;
    ctx.fillStyle = this._fill;
    ctx.strokeStyle = this._stroke;
    ctx.lineWidth = this._lineWidth;
  }

  rect(x, y, w, h) {
    this._applyStyle();
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    if (this._doFill) ctx.fill();
    if (this._doStroke && this._lineWidth > 0) ctx.stroke();
  }

  circle(x, y, diameter) {
    this.ellipse(x, y, diameter, diameter);
  }

  ellipse(x, y, w, h = w) {
    this._applyStyle();
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(w) / 2, Math.abs(h) / 2, 0, 0, Math.PI * 2);
    if (this._doFill) ctx.fill();
    if (this._doStroke && this._lineWidth > 0) ctx.stroke();
  }

  arc(x, y, w, h, start, stop) {
    this._applyStyle();
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.ellipse(x, y, Math.abs(w) / 2, Math.abs(h) / 2, 0, start, stop);
    if (this._doFill) ctx.fill();
    if (this._doStroke && this._lineWidth > 0) ctx.stroke();
  }

  line(x1, y1, x2, y2) {
    if (!this._doStroke || this._lineWidth <= 0) return;
    this._applyStyle();
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  beginShape() {
    this._vertices = [];
  }

  vertex(x, y) {
    if (this._vertices) this._vertices.push([x, y]);
  }

  endShape(close = false) {
    const v = this._vertices;
    this._vertices = null;
    if (!v || v.length === 0) return;
    this._applyStyle();
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.moveTo(v[0][0], v[0][1]);
    for (let i = 1; i < v.length; i++) ctx.lineTo(v[i][0], v[i][1]);
    if (close) ctx.closePath();
    if (this._doFill) ctx.fill();
    if (this._doStroke && this._lineWidth > 0) ctx.stroke();
  }
}
