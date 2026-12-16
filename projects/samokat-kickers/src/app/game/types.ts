export type Phase = 'ready' | 'playing' | 'over';
export type WallSide = 'left' | 'right';
export type DeathCause = 'fall' | 'hazard';

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  wall: WallSide | null;
  attached: boolean;
  tilt: number;
  stretch: number;
}

export interface PackageItem {
  x: number;
  y: number;
  r: number;
  golden: boolean;
  phase: number;
}

export interface Hazard {
  side: WallSide;
  y: number;
  height: number;
  seed: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  gravity: number;
}

export interface FloatText {
  x: number;
  y: number;
  text: string;
  life: number;
  max: number;
  color: string;
}

export const GRAVITY = 2000;
export const JUMP_TIME = 0.42;
export const JUMP_VY = 640;
export const SLIDE_SPEED = 90;

export const PINK = '#ff2e63';
export const PINK_DARK = '#e01245';
export const HAZARD = '#ff3355';
export const WHITE = '#ffffff';

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function mod(value: number, m: number): number {
  return ((value % m) + m) % m;
}

export function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return ((h >>> 0) % 1000) / 1000;
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}
