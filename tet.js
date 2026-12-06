"use strict";

const PEACH_TONES = [
  ["#9f1f49", "#ec789b", "#ffcfda"],
  ["#aa365d", "#f399ad", "#ffe6db"],
  ["#84263f", "#e46789", "#ffbcca"],
];
const MAI_TONE = ["#a95624", "#f6bd45", "#fff1a9"];

function paintBlossom(ctx, x, y, size, turn, colors) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size, size);

  const fill = ctx.createRadialGradient(0, 0, 0.08, 0, 0, 1);
  fill.addColorStop(0, colors[0]);
  fill.addColorStop(0.55, colors[1]);
  fill.addColorStop(1, colors[2]);
  ctx.fillStyle = fill;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 0.04);
    ctx.bezierCurveTo(-0.5, -0.26, -0.59, -0.84, -0.21, -0.98);
    ctx.quadraticCurveTo(-0.08, -1.04, 0.02, -0.95);
    ctx.quadraticCurveTo(0.13, -1.02, 0.27, -0.93);
    ctx.bezierCurveTo(0.62, -0.76, 0.43, -0.23, 0, 0.04);
    ctx.fill();
    ctx.rotate(Math.PI * 0.4);
  }

  ctx.fillStyle = colors[0];
  ctx.beginPath();
  ctx.arc(0, 0, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 0.022;
  ctx.strokeStyle = "#ffe7b4aa";
  ctx.fillStyle = "#ffdc8c";
  for (let i = 0; i < 8; i += 1) {
    const tip = i % 2 === 0 ? 0.34 : 0.26;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, tip);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, tip, 0.038, 0, Math.PI * 2);
    ctx.fill();
    ctx.rotate(Math.PI * 0.25);
  }
  ctx.restore();
}

function paintFallingPetal(ctx, x, y, size, turn, flutter, colors) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.scale(size * flutter, size);
  const fill = ctx.createLinearGradient(0, 0.7, 0, -0.9);
  fill.addColorStop(0, colors[0]);
  fill.addColorStop(0.48, colors[1]);
  fill.addColorStop(1, colors[2]);
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(0, 0.7);
  ctx.bezierCurveTo(-0.82, 0.07, -0.65, -0.85, -0.19, -0.85);
  ctx.quadraticCurveTo(0, -0.88, 0.08, -0.73);
  ctx.quadraticCurveTo(0.36, -0.84, 0.53, -0.57);
  ctx.bezierCurveTo(0.83, -0.08, 0.23, 0.51, 0, 0.7);
  ctx.fill();
  ctx.restore();
}

class TetDecor {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext("2d");
    this.width = 0;
    this.height = 0;
    this.elapsed = 0;
    this.frame = 0;

    this.particles = Array.from({ length: 34 }, (_, index) => {
      const fraction = (seed) => ((index * seed + 13) % 101) / 101;
      const blossom = index < 11;
      return {
        blossom,
        right: index % 2 === 1,
        edge: 0.06 + fraction(31) * 0.3,
        start: fraction(43),
        speed: blossom ? 36 + fraction(29) * 24 : 46 + fraction(29) * 34,
        size: blossom ? 11 + fraction(17) * 7 : 5 + fraction(17) * 6,
        phase: fraction(53) * Math.PI * 2,
        turn: (fraction(67) - 0.5) * (blossom ? 0.5 : 0.95),
        colors: blossom && index % 3 === 1 ? MAI_TONE : PEACH_TONES[index % PEACH_TONES.length],
        opacity: 0.69 + fraction(11) * 0.3,
      };
    });

    const resize = () => this.resize();
    if ("ResizeObserver" in window) this.observer = new ResizeObserver(resize);
    else window.addEventListener("resize", resize);
  }

  setVisible(visible) {
    if (visible === !this.canvas.hidden) return;
    this.canvas.hidden = !visible;
    if (visible) {
      this.resize();
      this.observer?.observe(this.canvas);
    } else {
      this.observer?.disconnect();
    }
    this.updateMotion();
  }

  resize() {
    const { canvas, context } = this;
    if (canvas.hidden || !context) return;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    if (!width || !height || (width === this.width && height === this.height && scale === this.scale)) return;

    this.width = width;
    this.height = height;
    this.scale = scale;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    this.drawPetals();
  }

  drawPetals() {
    const { context: ctx, width, height, elapsed } = this;
    if (!ctx || !width || !height) return;
    ctx.clearRect(0, 0, width, height);
    const span = height + 52;
    const scale = Math.max(0.72, Math.min(1, width / 520));
    const count = width < 520 ? 22 : this.particles.length;
    for (let index = 0; index < count; index += 1) {
      const flower = this.particles[index];
      const progress = (flower.start * span + elapsed * flower.speed) % span;
      const phase = flower.phase + elapsed * 0.56;
      const x = width * (flower.right ? 1 - flower.edge : flower.edge) + Math.sin(phase) * (flower.blossom ? 14 : 22) * scale;
      const y = progress - 26;
      const twirl = flower.phase + elapsed * flower.turn;
      ctx.globalAlpha = flower.opacity * Math.min(1, progress / 27, (span - progress) / 31);
      if (flower.blossom) {
        paintBlossom(ctx, x, y, flower.size * scale, twirl, flower.colors);
      } else {
        paintFallingPetal(ctx, x, y, flower.size * scale, twirl, 0.54 + Math.abs(Math.cos(phase)) * 0.45, flower.colors);
      }
    }
    ctx.globalAlpha = 1;
  }

  updateMotion() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    if (this.canvas.hidden || !this.context) return;

    let previous = null;
    const step = (now) => {
      if (previous !== null) this.elapsed += Math.min((now - previous) / 1000, 0.065);
      previous = now;
      this.drawPetals();
      this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
}
