import { SamokatGame } from './game';
import {
  drawHazards,
  drawJumpFlash,
  drawPackages,
  drawParticles,
  drawPlayer,
  drawTexts
} from './render-sprites';
import { hash, mod, WHITE } from './types';

export function renderGame(ctx: CanvasRenderingContext2D, game: SamokatGame): void {
  const w = game.width;
  const h = game.height;

  ctx.clearRect(0, 0, w, h);

  const shakeX = (Math.random() - 0.5) * game.shake;
  const shakeY = (Math.random() - 0.5) * game.shake;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  drawSky(ctx, game, w, h);
  drawParallax(ctx, game, w, h, 0.22, 520, '#0d1120', 0.55, false);
  drawParallax(ctx, game, w, h, 0.42, 380, '#111628', 0.9, true);
  drawWalls(ctx, game, w, h);
  drawHazards(ctx, game);
  drawPackages(ctx, game);
  drawPlayer(ctx, game);
  drawParticles(ctx, game);
  drawTexts(ctx, game);
  drawJumpFlash(ctx, game);

  ctx.restore();

  drawVignette(ctx, w, h);
}

function drawSky(ctx: CanvasRenderingContext2D, game: SamokatGame, w: number, h: number): void {
  const gradient = ctx.createLinearGradient(0, 0, 0, h);
  gradient.addColorStop(0, '#080b14');
  gradient.addColorStop(0.5, '#120e22');
  gradient.addColorStop(1, '#2a0d27');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);

  const mx = w * 0.5;
  const my = h * 0.18;
  const glow = ctx.createRadialGradient(mx, my, 4, mx, my, Math.max(w, h) * 0.5);
  glow.addColorStop(0, 'rgba(255, 46, 99, 0.3)');
  glow.addColorStop(0.35, 'rgba(255, 46, 99, 0.1)');
  glow.addColorStop(1, 'rgba(255, 46, 99, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  ctx.beginPath();
  ctx.arc(mx, my, Math.min(w, h) * 0.05, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255, 120, 165, 0.95)';
  ctx.fill();

  const offset = mod(-game.cameraY * 0.06, h);
  ctx.fillStyle = WHITE;
  for (let i = 0; i < 46; i++) {
    const x = hash(i, 11) * w;
    const y = mod(hash(i, 12) * h + offset, h);
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(game.time * 1.4 + i));
    ctx.globalAlpha = 0.22 * twinkle;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
}

function drawParallax(
  ctx: CanvasRenderingContext2D,
  game: SamokatGame,
  w: number,
  h: number,
  factor: number,
  tileH: number,
  color: string,
  alpha: number,
  windows: boolean
): void {
  const scroll = -game.cameraY * factor;
  const base = Math.floor(scroll / tileH);
  const offset = scroll - base * tileH;

  ctx.save();
  ctx.globalAlpha = alpha;

  for (let j = -1; j * tileH + offset < h + tileH; j++) {
    const tileIndex = base + j;
    const top = j * tileH + offset;
    const baseline = top + tileH;

    let x = -20;
    let col = 0;
    while (x < w + 20) {
      const bw = 46 + hash(tileIndex, col * 3 + 1) * 70;
      const bh = tileH * (0.3 + hash(tileIndex, col * 3 + 2) * 0.55);

      ctx.fillStyle = color;
      ctx.fillRect(x, baseline - bh, bw - 4, bh);

      if (windows) {
        const cols = Math.max(1, Math.floor((bw - 14) / 16));
        const rows = Math.max(1, Math.floor(bh / 30));
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            if (hash(tileIndex * 13 + col * 7 + r, c + 5) > 0.84) {
              ctx.globalAlpha = alpha * 0.4;
              ctx.fillStyle = '#ff87a8';
              ctx.fillRect(x + 7 + c * 16, baseline - bh + 12 + r * 30, 6, 10);
              ctx.globalAlpha = alpha;
              ctx.fillStyle = color;
            }
          }
        }
      }

      x += bw;
      col++;
    }
  }

  ctx.restore();
}

function drawWalls(ctx: CanvasRenderingContext2D, game: SamokatGame, w: number, h: number): void {
  drawWall(ctx, game, 0, game.wallWidth, h, 'left');
  drawWall(ctx, game, w - game.wallWidth, game.wallWidth, h, 'right');
}

function drawWall(
  ctx: CanvasRenderingContext2D,
  game: SamokatGame,
  x: number,
  width: number,
  h: number,
  side: 'left' | 'right'
): void {
  const gradient = ctx.createLinearGradient(x, 0, x + width, 0);
  if (side === 'left') {
    gradient.addColorStop(0, '#0a0d16');
    gradient.addColorStop(0.7, '#151024');
    gradient.addColorStop(1, '#241031');
  } else {
    gradient.addColorStop(0, '#241031');
    gradient.addColorStop(0.3, '#151024');
    gradient.addColorStop(1, '#0a0d16');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(x, 0, width, h);

  const colW = 20;
  const colGap = 14;
  const rowH = 24;
  const rowGap = 20;
  const pad = 12;
  const startX = x + pad;
  const endX = x + width - pad;
  const step = rowH + rowGap;

  const rowStart = Math.floor((game.cameraY - 60) / step);
  const rowEnd = Math.ceil((game.cameraY + h + 60) / step);

  for (let r = rowStart; r <= rowEnd; r++) {
    const sy = r * step - game.cameraY;
    if (sy < -rowH || sy > h) {
      continue;
    }
    let c = 0;
    for (let wx = startX; wx + colW <= endX; wx += colW + colGap, c++) {
      const lit = hash(r, c + (side === 'left' ? 0 : 70));
      if (lit > 0.72) {
        ctx.fillStyle = lit > 0.9 ? 'rgba(255, 214, 224, 0.55)' : 'rgba(255, 96, 140, 0.4)';
      } else {
        ctx.fillStyle = 'rgba(120, 140, 200, 0.08)';
      }
      ctx.fillRect(wx, sy, colW, rowH);
    }
  }

  const edgeX = side === 'left' ? x + width : x;
  ctx.save();
  ctx.shadowColor = 'rgba(255, 46, 99, 0.85)';
  ctx.shadowBlur = 16;
  const neon = ctx.createLinearGradient(0, 0, 0, h);
  neon.addColorStop(0, 'rgba(255, 46, 99, 0.15)');
  neon.addColorStop(0.5, 'rgba(255, 46, 99, 0.9)');
  neon.addColorStop(1, 'rgba(255, 46, 99, 0.3)');
  ctx.fillStyle = neon;
  ctx.fillRect(side === 'left' ? edgeX - 3 : edgeX, 0, 3, h);
  ctx.restore();
}

function drawVignette(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const gradient = ctx.createRadialGradient(
    w / 2,
    h / 2,
    Math.min(w, h) * 0.35,
    w / 2,
    h / 2,
    Math.max(w, h) * 0.75
  );
  gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
}
