import { SamokatGame } from './game';
import { HAZARD, PINK, PINK_DARK, roundRect, WHITE } from './types';

export function drawPackages(ctx: CanvasRenderingContext2D, game: SamokatGame): void {
  for (const pkg of game.packages) {
    const bob = Math.sin(game.time * 2.2 + pkg.phase) * 7;
    const x = pkg.x;
    const y = pkg.y - game.cameraY + bob;
    const r = pkg.r;

    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.sin(game.time * 1.5 + pkg.phase) * 0.08);

    ctx.shadowColor = pkg.golden ? 'rgba(255, 209, 102, 0.9)' : 'rgba(255, 46, 99, 0.85)';
    ctx.shadowBlur = 20;

    const bag = ctx.createLinearGradient(0, -r, 0, r);
    if (pkg.golden) {
      bag.addColorStop(0, '#ffe08a');
      bag.addColorStop(1, '#f0a72f');
    } else {
      bag.addColorStop(0, '#ff5c7f');
      bag.addColorStop(1, PINK_DARK);
    }
    roundRect(ctx, -r, -r * 0.8, r * 2, r * 1.7, r * 0.45);
    ctx.fillStyle = bag;
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.strokeStyle = pkg.golden ? '#7a4a00' : 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = Math.max(2, r * 0.16);
    ctx.beginPath();
    ctx.arc(0, -r * 0.8, r * 0.5, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.38, 0, Math.PI * 2);
    ctx.fillStyle = pkg.golden ? '#7a4a00' : WHITE;
    ctx.fill();

    ctx.strokeStyle = pkg.golden ? '#ffe08a' : PINK;
    ctx.lineWidth = Math.max(1.5, r * 0.12);
    ctx.beginPath();
    ctx.arc(0, r * 0.2, r * 0.2, -Math.PI * 0.55, Math.PI * 0.55);
    ctx.stroke();

    ctx.restore();
  }
}

export function drawHazards(ctx: CanvasRenderingContext2D, game: SamokatGame): void {
  for (const hazard of game.hazards) {
    const sy = hazard.y - game.cameraY;
    if (sy > game.height + 40 || sy + hazard.height < -40) {
      continue;
    }

    const faceX = hazard.side === 'left' ? game.leftFace : game.rightFace;
    const spike = 16;
    const count = Math.max(1, Math.floor(hazard.height / 18));
    const step = hazard.height / count;

    ctx.save();
    ctx.shadowColor = 'rgba(255, 51, 85, 0.75)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(255, 51, 85, 0.95)';
    if (hazard.side === 'left') {
      roundRect(ctx, faceX - 8, sy, 8, hazard.height, 3);
    } else {
      roundRect(ctx, faceX, sy, 8, hazard.height, 3);
    }
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = HAZARD;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < count; i++) {
      const y0 = sy + i * step;
      const y1 = y0 + step;
      const mid = (y0 + y1) / 2;
      ctx.beginPath();
      if (hazard.side === 'left') {
        ctx.moveTo(faceX, y0 + 2);
        ctx.lineTo(faceX + spike, mid);
        ctx.lineTo(faceX, y1 - 2);
      } else {
        ctx.moveTo(faceX, y0 + 2);
        ctx.lineTo(faceX - spike, mid);
        ctx.lineTo(faceX, y1 - 2);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}

export function drawPlayer(ctx: CanvasRenderingContext2D, game: SamokatGame): void {
  const p = game.player;
  const x = p.x;
  const y = p.y - game.cameraY;
  const r = p.r;
  const facing = p.attached ? (p.wall === 'left' ? 1 : -1) : p.vx >= 0 ? 1 : -1;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(p.tilt);
  const stretch = p.stretch;
  ctx.scale(1 / Math.sqrt(stretch), stretch);
  ctx.scale(facing, 1);

  // backpack (behind, toward the wall)
  ctx.fillStyle = PINK_DARK;
  roundRect(ctx, -r * 1.5, -r * 0.25, r * 1.5, r * 1.8, r * 0.5);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(-r * 0.75, r * 0.65, r * 0.4, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(-r * 0.68, r * 0.6, r * 0.16, 0, Math.PI * 2);
  ctx.fillStyle = PINK;
  ctx.fill();

  // legs
  ctx.fillStyle = '#1b2233';
  roundRect(ctx, -r * 0.5, r * 0.7, r * 0.42, r * 0.75, r * 0.18);
  ctx.fill();
  roundRect(ctx, r * 0.08, r * 0.7, r * 0.42, r * 0.75, r * 0.18);
  ctx.fill();

  // shoes
  ctx.fillStyle = WHITE;
  ctx.beginPath();
  ctx.ellipse(-r * 0.29, r * 1.5, r * 0.3, r * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(r * 0.29, r * 1.5, r * 0.3, r * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();

  // jacket / body
  const jacket = ctx.createLinearGradient(0, -r, 0, r);
  jacket.addColorStop(0, '#ff5c7f');
  jacket.addColorStop(1, PINK);
  roundRect(ctx, -r * 0.78, -r * 0.85, r * 1.66, r * 1.75, r * 0.5);
  ctx.fillStyle = jacket;
  ctx.fill();

  // zipper
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = Math.max(1.4, r * 0.1);
  ctx.beginPath();
  ctx.moveTo(r * 0.16, -r * 0.55);
  ctx.lineTo(r * 0.16, r * 0.6);
  ctx.stroke();

  // front arm
  ctx.fillStyle = PINK;
  roundRect(ctx, r * 0.45, -r * 0.1, r * 0.7, r * 0.4, r * 0.2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 1.14, r * 0.1, r * 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#ffcfa3';
  ctx.fill();

  // head
  ctx.beginPath();
  ctx.arc(r * 0.12, -r * 1.28, r * 0.62, 0, Math.PI * 2);
  ctx.fillStyle = '#ffcfa3';
  ctx.fill();

  // cap
  ctx.beginPath();
  ctx.arc(r * 0.12, -r * 1.34, r * 0.64, Math.PI, Math.PI * 2);
  ctx.closePath();
  ctx.fillStyle = PINK;
  ctx.fill();
  roundRect(ctx, r * 0.1, -r * 1.46, r * 1.05, r * 0.16, r * 0.08);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.12, -r * 1.82, r * 0.13, 0, Math.PI * 2);
  ctx.fillStyle = WHITE;
  ctx.fill();

  // eyes + smile
  ctx.fillStyle = '#141824';
  ctx.beginPath();
  ctx.arc(r * 0.24, -r * 1.24, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(r * 0.56, -r * 1.24, r * 0.09, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#b4663f';
  ctx.lineWidth = Math.max(1.2, r * 0.07);
  ctx.beginPath();
  ctx.arc(r * 0.4, -r * 1.06, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();

  ctx.restore();
}

export function drawParticles(ctx: CanvasRenderingContext2D, game: SamokatGame): void {
  for (const p of game.particles) {
    const alpha = Math.max(0, p.life / p.max);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y - game.cameraY, p.size * (0.4 + alpha * 0.6), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawTexts(ctx: CanvasRenderingContext2D, game: SamokatGame): void {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const t of game.texts) {
    const alpha = Math.max(0, t.life / t.max);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = t.color;
    ctx.font = `800 ${Math.round(game.width * 0.045)}px system-ui, sans-serif`;
    ctx.fillText(t.text, t.x, t.y - game.cameraY);
  }
  ctx.globalAlpha = 1;
}

export function drawJumpFlash(ctx: CanvasRenderingContext2D, game: SamokatGame): void {
  if (game.jumpFlash <= 0) {
    return;
  }
  ctx.fillStyle = `rgba(255, 46, 99, ${0.05 * game.jumpFlash})`;
  ctx.fillRect(0, 0, game.width, game.height);
}
