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
import { SamokatGame } from './game/game';
import { Prize, PRIZES } from './game/prizes';
import { Sfx } from './game/sfx';
import { renderGame } from './game/render-world';
import { DeathCause } from './game/types';

type UiPhase = 'ready' | 'playing' | 'over';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements AfterViewInit, OnDestroy {
  private readonly zone = inject(NgZone);

  @ViewChild('canvas', { static: false }) canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('stage', { static: false }) stageRef!: ElementRef<HTMLDivElement>;

  readonly game = new SamokatGame();
  readonly phase = signal<UiPhase>('ready');
  readonly meters = signal(0);
  readonly orders = signal(0);
  readonly points = signal(0);
  readonly cause = signal<DeathCause>('fall');
  readonly best = signal(this.loadBest());
  readonly prizes = PRIZES;
  readonly selectedPrize = signal<string | null>(null);

  private readonly sfx = new Sfx();
  readonly muted = signal(this.sfx.isMuted);

  private ctx: CanvasRenderingContext2D | null = null;
  private raf = 0;
  private lastTime = 0;
  private hudAccum = 0;
  private resizeObserver?: ResizeObserver;

  private readonly loop = (time: number): void => {
    this.raf = requestAnimationFrame(this.loop);
    const dt = this.lastTime ? (time - this.lastTime) / 1000 : 1 / 60;
    this.lastTime = time;

    this.game.update(dt);

    if (this.game.phase === 'over' && this.phase() !== 'over') {
      this.zone.run(() => this.onGameOver());
    }

    if (this.ctx) {
      renderGame(this.ctx, this.game);
    }

    this.hudAccum += dt;
    if (this.hudAccum >= 0.08) {
      this.hudAccum = 0;
      this.zone.run(() => this.syncHud());
    }
  };

  constructor() {
    this.game.onSfx = (name) => this.sfx.play(name);
  }

  ngAfterViewInit(): void {
    this.resizeObserver = new ResizeObserver(() => this.resizeCanvas());
    this.resizeObserver.observe(this.stageRef.nativeElement);
    this.resizeCanvas();

    this.zone.runOutsideAngular(() => {
      this.raf = requestAnimationFrame(this.loop);
    });
  }

  ngOnDestroy(): void {
    cancelAnimationFrame(this.raf);
    this.resizeObserver?.disconnect();
    this.sfx.dispose();
  }

  @HostListener('window:keydown', ['$event'])
  onKey(event: KeyboardEvent): void {
    if (event.code !== 'Space' && event.code !== 'ArrowUp') {
      return;
    }
    if ((event.target as HTMLElement | null)?.closest('button')) {
      return;
    }
    event.preventDefault();
    this.sfx.unlock();
    if (this.phase() === 'over') {
      this.start();
      return;
    }
    this.press();
  }

  onPointer(): void {
    this.press();
  }

  private press(): void {
    this.sfx.unlock();
    if (this.phase() === 'playing') {
      this.game.tap();
      return;
    }
    if (this.phase() === 'ready') {
      this.start();
    }
  }

  start(): void {
    this.sfx.unlock();
    this.game.start();
    this.phase.set('playing');
    this.selectedPrize.set(null);
    this.lastTime = 0;
    this.hudAccum = 0;
    this.syncHud();
    this.sfx.play('start');
  }

  private onGameOver(): void {
    this.phase.set('over');
    this.cause.set(this.game.deathCause);
    this.selectedPrize.set(null);
    this.syncHud();
    const finalPoints = this.game.points;
    if (finalPoints > this.best()) {
      this.best.set(finalPoints);
      this.saveBest(finalPoints);
      window.setTimeout(() => this.sfx.play('record'), 320);
    }
  }

  isUnlocked(prize: Prize): boolean {
    return this.points() >= prize.minPoints;
  }

  selectPrize(prize: Prize): void {
    if (this.isUnlocked(prize)) {
      this.selectedPrize.set(prize.id);
      this.sfx.unlock();
      this.sfx.play('prize');
    }
  }

  toggleMute(event: Event): void {
    event.stopPropagation();
    this.sfx.unlock();
    const muted = this.sfx.toggle();
    this.muted.set(muted);
    if (!muted) {
      this.sfx.play('prize');
    }
  }

  private syncHud(): void {
    this.meters.set(this.game.heightMeters);
    this.orders.set(this.game.orders);
    this.points.set(this.game.points);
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
    this.game.resize(rect.width, rect.height);
  }

  private loadBest(): number {
    try {
      return Number(localStorage.getItem('samokat-kickers:best') || 0) || 0;
    } catch {
      return 0;
    }
  }

  private saveBest(value: number): void {
    try {
      localStorage.setItem('samokat-kickers:best', String(value));
    } catch {
      /* ignore */
    }
  }
}
