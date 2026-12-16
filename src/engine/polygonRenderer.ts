import type { PolygonConfig, PolygonMotionMode } from '../types/visuals';

export function createDefaultPolygonConfig(overrides?: Partial<PolygonConfig>): PolygonConfig {
  return {
    sides: 6,
    radius: 0.42,
    fillColor: '#5E0B10',
    strokeColor: '#FF2A1A',
    strokeWidth: 4,
    opacity: 0.92,
    rotation: 0,
    rotationSpeed: 18,
    rotationDir: 1,
    motion: 'static',
    amplitude: 0.14,
    frequency: 0.8,
    seed: 1024,
    ...overrides,
  };
}

/** Deterministic PRNG (Mulberry32) so seeds always produce the exact same polygon */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RANDOM_FILLS = ['#5E0B10', '#1C090C', '#A80D12', '#151517', '#2B0A18', '#0C1A2A', '#261409'];
const RANDOM_STROKES = ['#FF2A1A', '#F4F1EC', '#FFB020', '#FF4D4D', '#00F5FF', '#A80D12'];
const MOTIONS: PolygonMotionMode[] = ['static', 'oscillate', 'orbit', 'drift', 'path'];

export function randomizePolygonConfig(seed: number): PolygonConfig {
  const rand = mulberry32(seed);
  const sides = Math.floor(3 + rand() * 14); // crisp geometric variety (3..16), user can slide up to 64
  const radius = Number((0.18 + rand() * 0.42).toFixed(2));
  const fillColor = RANDOM_FILLS[Math.floor(rand() * RANDOM_FILLS.length)]!;
  const strokeColor = RANDOM_STROKES[Math.floor(rand() * RANDOM_STROKES.length)]!;
  const strokeWidth = Math.round(1 + rand() * 10);
  const opacity = Number((0.55 + rand() * 0.45).toFixed(2));
  const rotation = Math.round(rand() * 360);
  const rotationSpeed = Math.round(rand() * 90);
  const rotationDir: 1 | -1 = rand() > 0.5 ? 1 : -1;
  const motion = MOTIONS[Math.floor(rand() * MOTIONS.length)]!;
  const amplitude = Number((0.06 + rand() * 0.24).toFixed(2));
  const frequency = Number((0.3 + rand() * 2.2).toFixed(2));

  return {
    sides,
    radius,
    fillColor,
    strokeColor,
    strokeWidth,
    opacity,
    rotation,
    rotationSpeed,
    rotationDir,
    motion,
    amplitude,
    frequency,
    seed,
  };
}

export function renderPolygonToCanvas(
  canvas: HTMLCanvasElement,
  cfg: PolygonConfig,
  timeSec: number,
  audioBeat = 0,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const minDim = Math.min(w, h);
  const sides = Math.max(3, Math.min(64, Math.round(cfg.sides)));
  const ampPx = cfg.amplitude * minDim;
  const freq = Math.max(0.05, cfg.frequency);
  const t = timeSec * freq;

  let dx = 0;
  let dy = 0;
  if (cfg.motion === 'oscillate') {
    dx = Math.sin(t * Math.PI * 2) * ampPx;
    dy = Math.sin(t * Math.PI * 4) * ampPx * 0.35;
  } else if (cfg.motion === 'orbit') {
    dx = Math.cos(t * Math.PI * 2) * ampPx;
    dy = Math.sin(t * Math.PI * 2) * ampPx;
  } else if (cfg.motion === 'drift') {
    dx = Math.sin(t * 1.7 + cfg.seed * 0.1) * ampPx;
    dy = Math.cos(t * 1.13 + cfg.seed * 0.3) * ampPx * 0.75;
  } else if (cfg.motion === 'path') {
    // Figure-eight Lissajous path
    dx = Math.sin(t * Math.PI * 2) * ampPx;
    dy = Math.sin(t * Math.PI * 4) * ampPx * 0.55;
  }

  const cx = w * 0.5 + dx;
  const cy = h * 0.5 + dy;
  const radius = Math.max(8, cfg.radius * minDim * 0.5 * (1 + audioBeat * 0.08));
  const angleRad =
    ((cfg.rotation + cfg.rotationSpeed * cfg.rotationDir * timeSec) * Math.PI) / 180;

  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, cfg.opacity));
  ctx.translate(cx, cy);
  ctx.rotate(angleRad);

  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 - Math.PI * 0.5;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  if (cfg.fillColor && cfg.fillColor !== 'transparent') {
    ctx.fillStyle = cfg.fillColor;
    ctx.fill();
  }

  if (cfg.strokeWidth > 0) {
    ctx.strokeStyle = cfg.strokeColor || '#FF2A1A';
    ctx.lineWidth = Math.max(0.5, cfg.strokeWidth * (minDim / 600));
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  ctx.restore();
}
