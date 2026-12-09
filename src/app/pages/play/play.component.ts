import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  NgZone,
  OnDestroy,
  ViewChild,
  inject,
  signal
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { ProgressBarModule } from 'primeng/progressbar';
import { GAME_DURATION, GameEngine } from '../../core/game-engine';
import { BoxKind, FallingBox, GameResult, RewardTier } from '../../core/models';
import { getNextReward, getReward } from '../../core/rewards';
import { ScoreService } from '../../core/score.service';

type Phase = 'ready' | 'playing' | 'paused' | 'over';

@Component({
  selector: 'app-play',
  standalone: true,
  imports: [FormsModule, ButtonModule, InputTextModule, ProgressBarModule],
  templateUrl: './play.component.html',
  styleUrl: './play.component.scss'
})
export class PlayComponent implements AfterViewInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly zone = inject(NgZone);
  private readonly scores = inject(ScoreService);

  @ViewChild('stageEl', { static: false }) stageRef!: ElementRef<HTMLDivElement>;
  @ViewChild('canvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;

  readonly engine = new GameEngine();

  readonly phase = signal<Phase>('ready');
  readonly score = signal(0);
  readonly combo = signal(0);
  readonly multiplier = signal(1);
  readonly lives = signal(3);
  readonly timeLeft = signal(GAME_DURATION);
  readonly timePct = signal(100);
  readonly best = signal(this.scores.best());
  readonly result = signal<GameResult | null>(null);
  readonly reward = signal<RewardTier>(getReward(0));
  readonly nextReward = signal<RewardTier | null>(getNextReward(0));
  readonly saved = signal(false);

  readonly hearts = [0, 1, 2];
  playerName = 'Студент';

  private ctx: CanvasRenderingContext2D | null = null;
  private raf = 0;
  private lastTime = 0;
  private hudAccum = 0;
  private resizeObserver?: ResizeObserver;
  private emblem: HTMLImageElement | null = null;
  private readonly emblemTints: Record<BoxKind, HTMLCanvasElement | null> = {
    good: null,
    golden: null,
    bomb: null
  };

  private readonly loop = (time: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.lastTime ? time - this.lastTime : 16;
    this.lastTime = time;

    if (this.phase() === 'playing') {
      this.engine.step(dt);
      if (this.engine.result) {
        this.zone.run(() => this.finish());
      }
    }

    this.render();

    this.hudAccum += dt;
    if (this.hudAccum >= 80) {
      this.hudAccum = 0;
      this.zone.run(() => this.syncHud());
    }
  };

  ngAfterViewInit(): void {
    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(this.stageRef.nativeElement);
    this.resizeCanvas();
    this.loadEmblem();

    this.zone.runOutsideAngular(() => {
      this.raf = requestAnimationFrame(this.loop);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
  }

  @HostListener('window:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (this.phase() === 'playing') {
        this.engine.nudge(event.key === 'ArrowLeft' ? -1 : 1);
        event.preventDefault();
      }
      return;
    }
    if (event.code === 'Space') {
      event.preventDefault();
      if (this.phase() === 'ready' || this.phase() === 'over') {
        this.startGame();
      } else {
        this.togglePause();
      }
    }
  }

  onPointer(event: PointerEvent): void {
    const stage = this.stageRef?.nativeElement;
    if (!stage) {
      return;
    }
    const rect = stage.getBoundingClientRect();
    if (rect.width === 0) {
      return;
    }
    this.engine.setPointerRatio((event.clientX - rect.left) / rect.width);
  }

  startGame(): void {
    this.result.set(null);
    this.saved.set(false);
    this.engine.start();
    this.phase.set('playing');
    this.lastTime = 0;
    this.hudAccum = 0;
    this.syncHud();
  }

  togglePause(): void {
    if (this.phase() === 'playing') {
      this.engine.pause();
      this.phase.set('paused');
    } else if (this.phase() === 'paused') {
      this.engine.resume();
      this.phase.set('playing');
      this.lastTime = 0;
    }
  }

  saveScore(): void {
    const result = this.result();
    if (this.saved() || !result) {
      return;
    }
    const name = (this.playerName || '').trim().slice(0, 24) || 'Студент';
    this.scores.add({
      name,
      score: result.score,
      combo: result.maxCombo,
      date: new Date().toLocaleDateString('ru-RU')
    });
    this.saved.set(true);
  }

  go(path: string): void {
    this.router.navigateByUrl(path);
  }

  private finish(): void {
    const result = this.engine.result;
    if (!result) {
      return;
    }
    this.result.set(result);
    this.reward.set(getReward(result.score));
    this.nextReward.set(getNextReward(result.score));
    this.best.set(Math.max(this.best(), result.score));
    this.saved.set(false);
    this.phase.set('over');
    this.syncHud();
  }

  private syncHud(): void {
    const engine = this.engine;
    this.score.set(engine.score);
    this.combo.set(engine.combo);
    this.multiplier.set(engine.multiplier);
    this.lives.set(engine.lives);
    this.timeLeft.set(Math.max(0, Math.ceil(engine.timeLeft)));
    this.timePct.set(Math.round((engine.timeLeft / GAME_DURATION) * 100));
  }

  private resizeCanvas(): void {
    if (!this.stageRef || !this.canvasRef) {
      return;
    }
    const stage = this.stageRef.nativeElement;
    const canvas = this.canvasRef.nativeElement;
    const rect = stage.getBoundingClientRect();
    if (rect.width < 10 || rect.height < 10) {
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }
    this.ctx = ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.engine.resize(rect.width, rect.height);
  }

  private loadEmblem(): void {
    const image = new Image();
    image.onload = () => {
      this.emblem = image;
      this.emblemTints.good = this.createEmblemTint('#1a1a1a');
      this.emblemTints.golden = this.createEmblemTint('#1a1a1a');
      this.emblemTints.bomb = null;
    };
    image.src = 'assets/brand/mospolytech-emblem-white.svg';
  }

  private createEmblemTint(color: string): HTMLCanvasElement | null {
    const source = this.emblem;
    if (!source) {
      return null;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 200;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return null;
    }
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  }

  private render(): void {
    const ctx = this.ctx;
    if (!ctx) {
      return;
    }
    const width = this.engine.width;
    const height = this.engine.height;

    ctx.clearRect(0, 0, width, height);

    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, '#121722');
    bg.addColorStop(1, '#0a0c12');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    const glow = ctx.createRadialGradient(width * 0.5, -height * 0.1, 10, width * 0.5, -height * 0.1, height * 0.7);
    glow.addColorStop(0, 'rgba(236, 37, 80, 0.2)');
    glow.addColorStop(1, 'rgba(236, 37, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 1;
    const grid = 40;
    for (let x = 0; x <= width; x += grid) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += grid) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    const floorY = this.engine.basket.y + 26;
    const floor = ctx.createLinearGradient(0, floorY, 0, height);
    floor.addColorStop(0, 'rgba(236, 37, 80, 0.1)');
    floor.addColorStop(1, 'rgba(236, 37, 80, 0)');
    ctx.fillStyle = floor;
    ctx.fillRect(0, floorY, width, height - floorY);

    for (const box of this.engine.boxes) {
      this.drawBox(ctx, box);
    }

    this.drawBasket(ctx);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    for (const popup of this.engine.popups) {
      ctx.globalAlpha = Math.max(0, popup.life / popup.max);
      ctx.fillStyle = popup.color;
      ctx.font = '800 16px Inter, Segoe UI, sans-serif';
      ctx.fillText(popup.text, popup.x, popup.y);
    }
    ctx.globalAlpha = 1;
  }

  private drawBox(ctx: CanvasRenderingContext2D, box: FallingBox): void {
    const size = box.size;
    const half = size / 2;

    ctx.save();
    ctx.translate(box.x + half, box.y + half);
    ctx.rotate(box.rot);

    const x = -half;
    const y = -half;
    const radius = size * 0.18;

    const fill = ctx.createLinearGradient(x, y, x, y + size);
    let border = '#a9743f';
    let symbol = 'М';
    let symbolColor = 'rgba(60, 35, 15, 0.92)';
    let glowColor = 'rgba(0, 0, 0, 0.45)';

    if (box.kind === 'golden') {
      fill.addColorStop(0, '#ffe08a');
      fill.addColorStop(1, '#f0a72f');
      border = '#c98a17';
      symbol = '★';
      symbolColor = '#7a4a00';
      glowColor = 'rgba(255, 176, 32, 0.55)';
    } else if (box.kind === 'bomb') {
      fill.addColorStop(0, '#ff5c66');
      fill.addColorStop(1, '#8b1020');
      border = '#ff8a92';
      symbol = '!';
      symbolColor = '#ffffff';
      glowColor = 'rgba(255, 60, 80, 0.5)';
    } else {
      fill.addColorStop(0, '#f4c78a');
      fill.addColorStop(1, '#cf9a5f');
    }

    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 8;
    this.roundRect(ctx, x, y, size, size, radius);
    ctx.fillStyle = fill;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    ctx.lineWidth = 2;
    ctx.strokeStyle = border;
    ctx.stroke();

    if (box.kind === 'bomb') {
      this.drawWarning(ctx, size);
    } else {
      const tint = this.emblemTints[box.kind];
      if (tint) {
        const emblemWidth = size * 0.66;
        const emblemHeight = emblemWidth * (200 / 240);
        ctx.drawImage(tint, -emblemWidth / 2, -emblemHeight / 2, emblemWidth, emblemHeight);
      } else {
        ctx.fillStyle = symbolColor;
        ctx.font = `900 ${Math.round(size * 0.5)}px Inter, Segoe UI, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(symbol, 0, 1);
      }
    }

    ctx.restore();
  }

  private drawWarning(ctx: CanvasRenderingContext2D, size: number): void {
    const width = size * 0.54;
    const height = size * 0.48;

    ctx.save();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -height * 0.6);
    ctx.lineTo(width * 0.5, height * 0.4);
    ctx.quadraticCurveTo(width * 0.5, height * 0.52, width * 0.36, height * 0.52);
    ctx.lineTo(-width * 0.36, height * 0.52);
    ctx.quadraticCurveTo(-width * 0.5, height * 0.52, -width * 0.5, height * 0.4);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#8b1020';
    const barWidth = width * 0.1;
    const barTop = -height * 0.2;
    const barHeight = height * 0.4;
    this.roundRect(ctx, -barWidth / 2, barTop, barWidth, barHeight, barWidth / 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(0, height * 0.32, barWidth * 0.62, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBasket(ctx: CanvasRenderingContext2D): void {
    const basket = this.engine.basket;
    const x = basket.x - basket.width / 2;
    const y = basket.y;

    ctx.save();
    ctx.shadowColor = 'rgba(236, 37, 80, 0.5)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    const grad = ctx.createLinearGradient(0, y, 0, y + basket.height);
    grad.addColorStop(0, '#ff5c7f');
    grad.addColorStop(1, '#c11340');
    this.roundRect(ctx, x, y, basket.width, basket.height, 12);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2;
    this.roundRect(ctx, x + 1, y + 1, basket.width - 2, basket.height - 2, 11);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      const gx = x + (basket.width * i) / 4;
      ctx.beginPath();
      ctx.moveTo(gx, y + 6);
      ctx.lineTo(gx, y + basket.height - 6);
      ctx.stroke();
    }
    ctx.restore();
  }

  private roundRect(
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
}
