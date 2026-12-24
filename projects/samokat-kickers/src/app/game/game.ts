import {
  clamp,
  DeathCause,
  FloatText,
  GRAVITY,
  Hazard,
  JUMP_TIME,
  JUMP_VY,
  PackageItem,
  Particle,
  Phase,
  PINK,
  Player,
  SLIDE_SPEED,
  WallSide,
  WHITE
} from './types';
import type { SoundName } from './sfx';

export class SamokatGame {
  onSfx: ((name: SoundName) => void) | null = null;

  phase: Phase = 'ready';
  width = 390;
  height = 780;
  time = 0;

  cameraY = 0;
  startY = 0;
  minY = 0;
  elapsed = 0;
  riseSpeed = 26;
  orders = 0;
  points = 0;
  combo = 0;
  deathCause: DeathCause = 'fall';
  shake = 0;
  jumpFlash = 0;

  player: Player = {
    x: 60,
    y: 400,
    vx: 0,
    vy: 0,
    r: 16,
    wall: 'left',
    attached: true,
    tilt: 0,
    stretch: 1
  };

  packages: PackageItem[] = [];
  hazards: Hazard[] = [];
  particles: Particle[] = [];
  texts: FloatText[] = [];

  wallWidth = 80;
  leftFace = 80;
  rightFace = 320;

  private nextPackageY = 0;
  private nextHazardY = 0;
  private lastHazardSide: WallSide = 'right';
  private comboTimer = 0;
  private trailAccum = 0;
  private overAt = 0;

  constructor() {
    this.resize(390, 780);
  }

  get distance(): number {
    return Math.max(0, this.startY - this.minY);
  }

  get heightMeters(): number {
    return Math.floor(this.distance / 12);
  }

  get score(): number {
    return this.points;
  }

  get canRestart(): boolean {
    return this.phase !== 'over' || Date.now() >= this.overAt;
  }

  resize(width: number, height: number): void {
    const prevH = this.height || height;
    this.width = Math.max(1, Math.round(width));
    this.height = Math.max(1, Math.round(height));

    this.wallWidth = Math.max(56, Math.min(this.width * 0.26, 120));
    this.leftFace = this.wallWidth;
    this.rightFace = this.width - this.wallWidth;
    this.player.r = Math.max(12, Math.min(24, this.width * 0.038));

    if (this.phase === 'ready') {
      this.resetPositions();
      return;
    }

    const frac = prevH > 0 ? (this.player.y - this.cameraY) / prevH : 0.6;
    this.player.y = this.cameraY + frac * this.height;
    if (this.player.wall === 'left') {
      this.player.x = this.leftFace + this.player.r;
    } else if (this.player.wall === 'right') {
      this.player.x = this.rightFace - this.player.r;
    }
  }

  start(): void {
    this.resetPositions();
    this.phase = 'playing';
    this.overAt = 0;
  }

  tap(): void {
    if (this.phase !== 'playing') {
      return;
    }
    const p = this.player;
    if (!p.attached) {
      return;
    }
    const gap = Math.max(40, this.rightFace - this.leftFace);
    const vx = gap / JUMP_TIME;
    p.vx = p.wall === 'left' ? vx : -vx;
    p.vy = -JUMP_VY;
    p.attached = false;
    p.wall = null;
    p.stretch = 1.3;
    this.shake = Math.min(this.shake + 3.2, 9);
    this.jumpFlash = 1;
    this.burst(p.x, p.y, 10, [WHITE, '#ff8fb0'], 160, 0.35);
    this.onSfx?.('jump');
  }

  update(rawDt: number): void {
    const dt = Math.min(Math.max(rawDt, 0), 0.05);
    this.time += dt;
    this.jumpFlash = Math.max(0, this.jumpFlash - dt * 4);

    if (this.phase === 'playing') {
      this.updateGameplay(dt);
    }

    this.updateParticles(dt);
    this.updateTexts(dt);

    this.shake *= Math.pow(0.0015, dt);
    if (this.shake < 0.15) {
      this.shake = 0;
    }
  }

  private resetPositions(): void {
    this.cameraY = 0;
    this.startY = this.height * 0.6;
    this.minY = this.startY;
    this.elapsed = 0;
    this.riseSpeed = 26;
    this.orders = 0;
    this.points = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.packages = [];
    this.hazards = [];
    this.particles = [];
    this.texts = [];
    this.shake = 0;
    this.time = 0;
    this.jumpFlash = 0;
    this.trailAccum = 0;
    this.nextPackageY = this.startY - 200;
    this.nextHazardY = this.startY - 650;
    this.lastHazardSide = 'right';
    this.deathCause = 'fall';

    this.player.y = this.startY;
    this.player.x = this.leftFace + this.player.r;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.wall = 'left';
    this.player.attached = true;
    this.player.tilt = 0;
    this.player.stretch = 1;

    this.fillPackages();
    this.fillHazards();
  }

  private updateGameplay(dt: number): void {
    const p = this.player;
    this.elapsed += dt;
    this.riseSpeed = Math.min(26 + this.elapsed * 1.4, 155);

    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    this.cameraY -= this.riseSpeed * dt;

    if (p.attached) {
      p.y += SLIDE_SPEED * dt;
      p.tilt += (0 - p.tilt) * Math.min(1, dt * 12);

      if (p.wall && this.hitsHazard(p.wall, p.y)) {
        this.hitHazard();
        return;
      }
    } else {
      p.vy += GRAVITY * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.tilt = clamp(p.vx / 800, -0.5, 0.5);

      if (p.x - p.r <= this.leftFace && p.vx < 0) {
        this.attach('left');
      } else if (p.x + p.r >= this.rightFace && p.vx > 0) {
        this.attach('right');
      }

      if (this.phase !== 'playing') {
        return;
      }

      this.trailAccum += dt;
      if (this.trailAccum >= 0.028) {
        this.trailAccum = 0;
        const life = 0.38;
        this.particles.push({
          x: p.x,
          y: p.y + p.r * 0.4,
          vx: -p.vx * 0.06,
          vy: 50,
          life,
          max: life,
          size: p.r * 0.36,
          color: 'rgba(255, 46, 99, 0.5)',
          gravity: 0
        });
      }
    }

    const targetCam = p.y - this.height * 0.52;
    if (targetCam < this.cameraY) {
      this.cameraY = targetCam;
    }

    if (p.y < this.minY) {
      this.minY = p.y;
    }

    p.stretch += (1 - p.stretch) * Math.min(1, dt * 10);

    this.fillPackages();
    this.fillHazards();
    this.updatePackages();
    this.updateHazards();

    const screenY = p.y - this.cameraY;
    if (screenY - p.r > this.height + 70) {
      this.endGame('fall');
    }
  }

  private attach(side: WallSide): void {
    const p = this.player;
    p.x = side === 'left' ? this.leftFace + p.r : this.rightFace - p.r;
    p.vx = 0;
    p.vy = 0;
    p.wall = side;
    p.attached = true;
    p.stretch = 0.78;

    if (this.hitsHazard(side, p.y)) {
      this.hitHazard();
      return;
    }

    this.shake = Math.min(this.shake + 2, 7);
    this.burst(p.x, p.y + p.r * 0.6, 12, [WHITE, '#ffd0dd', PINK], 190, 0.3);
  }

  private hitsHazard(side: WallSide, y: number): boolean {
    const hitRadius = this.player.r * 0.8;
    for (const hazard of this.hazards) {
      if (
        hazard.side === side &&
        y + hitRadius > hazard.y + 2 &&
        y - hitRadius < hazard.y + hazard.height - 2
      ) {
        return true;
      }
    }
    return false;
  }

  private hitHazard(): void {
    this.shake = 14;
    this.onSfx?.('hazard');
    this.burst(this.player.x, this.player.y, 24, ['#ff3355', WHITE, '#ff8fb0'], 300, 0.55);
    this.endGame('hazard');
  }

  private endGame(cause: DeathCause): void {
    if (this.phase === 'over') {
      return;
    }
    this.phase = 'over';
    this.deathCause = cause;
    if (cause === 'fall') {
      this.onSfx?.('fall');
    }
    this.shake = Math.max(this.shake, 12);
    this.overAt = Date.now() + 600;
    this.burst(this.player.x, this.player.y, 24, [PINK, WHITE, '#ff8fb0'], 260, 0.5);
  }

  private fillPackages(): void {
    const ahead = 950;
    let guard = 0;
    while (this.nextPackageY > this.minY - ahead && guard < 14) {
      this.spawnPackage(this.nextPackageY);
      this.nextPackageY -= 190 + Math.random() * 150;
      guard++;
    }
  }

  private spawnPackage(y: number): void {
    const innerLeft = this.leftFace + this.player.r * 2.2;
    const innerRight = this.rightFace - this.player.r * 2.2;
    if (innerRight <= innerLeft) {
      return;
    }
    const x = innerLeft + Math.random() * (innerRight - innerLeft);
    this.packages.push({
      x,
      y,
      r: Math.max(12, this.player.r * 0.95),
      golden: Math.random() < 0.12,
      phase: Math.random() * Math.PI * 2
    });
  }

  private updatePackages(): void {
    const p = this.player;
    for (let i = this.packages.length - 1; i >= 0; i--) {
      const pkg = this.packages[i];
      const dx = pkg.x - p.x;
      const dy = pkg.y - p.y;
      const reach = pkg.r + p.r;
      if (dx * dx + dy * dy <= reach * reach) {
        this.collect(pkg);
        this.packages.splice(i, 1);
        continue;
      }
      if (pkg.y - this.cameraY > this.height + 160) {
        this.packages.splice(i, 1);
      }
    }
  }

  private collect(pkg: PackageItem): void {
    const prevMultiplier = Math.min(3, 1 + Math.floor(this.combo / 4));
    this.orders += 1;
    this.combo += 1;
    this.comboTimer = 2.8;

    const base = pkg.golden ? 150 : 50;
    const multiplier = Math.min(3, 1 + Math.floor(this.combo / 4));
    const earned = base * multiplier;
    this.points += earned;
    this.onSfx?.(pkg.golden ? 'golden' : 'collect');
    if (multiplier > prevMultiplier) {
      this.onSfx?.('combo');
    }

    const life = 0.95;
    this.texts.push({
      x: pkg.x,
      y: pkg.y,
      text: multiplier > 1 ? `+${earned} ×${multiplier}` : `+${earned}`,
      life,
      max: life,
      color: pkg.golden ? '#ffd166' : WHITE
    });

    this.burst(
      pkg.x,
      pkg.y,
      pkg.golden ? 18 : 10,
      pkg.golden ? ['#ffd166', '#ffb020', WHITE] : [PINK, '#ff8fb0', WHITE],
      pkg.golden ? 280 : 200,
      pkg.golden ? 0.6 : 0.42
    );
    this.shake = Math.min(this.shake + (pkg.golden ? 3.5 : 1.4), 9);
  }

  private fillHazards(): void {
    const ahead = 1150;
    const ramp = Math.min(1, this.elapsed / 40);
    const base = 360 - 160 * ramp;
    const jitter = 120 - 50 * ramp;
    let guard = 0;
    while (this.nextHazardY > this.minY - ahead && guard < 10) {
      this.spawnHazard(this.nextHazardY);
      this.nextHazardY -= base + Math.random() * jitter;
      guard++;
    }
  }

  private spawnHazard(y: number): void {
    const side: WallSide = this.lastHazardSide === 'left' ? 'right' : 'left';
    this.lastHazardSide = side;
    this.hazards.push({
      side,
      y,
      height: 22,
      seed: Math.floor(Math.random() * 1000)
    });
  }

  private updateHazards(): void {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      if (this.hazards[i].y - this.cameraY > this.height + 200) {
        this.hazards.splice(i, 1);
      }
    }
  }

  private burst(
    x: number,
    y: number,
    count: number,
    colors: string[],
    speed: number,
    baseLife: number
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const s = speed * (0.3 + Math.random() * 0.7);
      const life = baseLife * (0.6 + Math.random() * 0.8);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * s,
        vy: Math.sin(angle) * s - speed * 0.25,
        life,
        max: life,
        size: 2 + Math.random() * 4,
        color: colors[(Math.random() * colors.length) | 0],
        gravity: 560
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  private updateTexts(dt: number): void {
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      t.y -= 42 * dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
      }
    }
  }
}
