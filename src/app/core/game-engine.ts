import { Basket, BoxKind, FallingBox, GameResult, Popup } from './models';

export const GAME_DURATION = 60;
const MAX_LEVEL = 8;
const COMBO_WINDOW = 2.6;

export class GameEngine {
  width = 480;
  height = 720;

  running = false;
  result: GameResult | null = null;

  score = 0;
  combo = 0;
  maxCombo = 0;
  multiplier = 1;
  lives = 3;
  timeLeft = GAME_DURATION;
  level = 1;

  boxes: FallingBox[] = [];
  popups: Popup[] = [];

  basket: Basket = { x: 240, y: 650, width: 104, height: 26 };

  private spawnTimer = 0;
  private elapsed = 0;
  private comboTimer = 0;
  private targetX = 240;
  private nextId = 1;

  constructor() {
    this.resetPosition();
  }

  resize(width: number, height: number): void {
    const prevWidth = this.width || width;
    this.width = Math.max(240, width);
    this.height = Math.max(360, height);

    this.basket.width = Math.round(Math.min(132, Math.max(84, this.width * 0.24)));
    this.basket.height = 26;
    this.basket.y = this.height - Math.max(64, this.height * 0.1);
    this.basket.x = this.clampBasket((this.basket.x / prevWidth) * this.width);
    this.targetX = this.basket.x;
  }

  reset(): void {
    this.running = false;
    this.result = null;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.multiplier = 1;
    this.lives = 3;
    this.timeLeft = GAME_DURATION;
    this.level = 1;
    this.boxes = [];
    this.popups = [];
    this.spawnTimer = 0;
    this.elapsed = 0;
    this.comboTimer = 0;
    this.nextId = 1;
    this.resetPosition();
  }

  start(): void {
    this.reset();
    this.running = true;
  }

  pause(): void {
    this.running = false;
  }

  resume(): void {
    if (!this.result) {
      this.running = true;
    }
  }

  setPointerRatio(ratio: number): void {
    const clamped = Math.max(0, Math.min(1, ratio));
    this.targetX = this.clampBasket(clamped * this.width);
  }

  nudge(direction: number): void {
    this.targetX = this.clampBasket(this.targetX + direction * 90);
  }

  step(dtMs: number): void {
    if (!this.running) {
      return;
    }

    const dt = Math.min(dtMs, 50) / 1000;

    this.timeLeft -= dt;
    if (this.timeLeft <= 0) {
      this.timeLeft = 0;
      this.endGame();
      return;
    }

    this.elapsed += dt;
    this.level = Math.min(MAX_LEVEL, 1 + Math.floor(this.elapsed / 9));

    this.updateBasket(dt);
    this.updateSpawning(dtMs);
    this.updateBoxes(dt);
    this.updatePopups(dt);
    this.updateComboWindow(dt);
  }

  private updateBasket(dt: number): void {
    const maxSpeed = 2200;
    const diff = this.targetX - this.basket.x;
    const stepLen = Math.min(Math.abs(diff), maxSpeed * dt);
    this.basket.x = this.clampBasket(this.basket.x + Math.sign(diff) * stepLen);
  }

  private updateSpawning(dtMs: number): void {
    const interval = Math.max(360, 900 - (this.level - 1) * 68);
    this.spawnTimer += dtMs;
    if (this.spawnTimer >= interval) {
      this.spawnTimer = 0;
      this.spawnBox();
    }
  }

  private updateBoxes(dt: number): void {
    const top = this.basket.y;
    const halfW = this.basket.width / 2;

    for (let i = this.boxes.length - 1; i >= 0; i--) {
      const box = this.boxes[i];
      box.y += box.vy * dt;
      box.rot += box.vrot * dt;

      const boxCenter = box.x + box.size / 2;
      const bottom = box.y + box.size;
      const withinBand = bottom >= top && box.y <= top + this.basket.height + 6;
      const overlapX = Math.abs(boxCenter - this.basket.x) <= halfW + box.size / 2 - 10;

      if (withinBand && overlapX) {
        this.collect(box);
        this.boxes.splice(i, 1);
        continue;
      }

      if (box.y > this.height + 24) {
        if (box.kind !== 'bomb') {
          this.combo = 0;
          this.multiplier = 1;
          this.comboTimer = 0;
        }
        this.boxes.splice(i, 1);
      }
    }
  }

  private updatePopups(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const popup = this.popups[i];
      popup.life -= dt;
      popup.y -= 42 * dt;
      if (popup.life <= 0) {
        this.popups.splice(i, 1);
      }
    }
  }

  private updateComboWindow(dt: number): void {
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.multiplier = 1;
      }
    }
  }

  private spawnBox(): void {
    const margin = 16;
    const size = 34 + Math.random() * 14;
    const x = margin + Math.random() * Math.max(1, this.width - margin * 2 - size);
    const vy = 150 + this.level * 28 + Math.random() * 50;

    this.boxes.push({
      id: this.nextId++,
      x,
      y: -size - 8,
      size,
      vy,
      kind: this.pickKind(),
      rot: (Math.random() - 0.5) * 0.4,
      vrot: (Math.random() - 0.5) * 2.4
    });
  }

  private pickKind(): BoxKind {
    const roll = Math.random();
    if (roll < 0.1) {
      return 'golden';
    }
    if (roll < 0.3) {
      return 'bomb';
    }
    return 'good';
  }

  private collect(box: FallingBox): void {
    if (box.kind === 'bomb') {
      this.lives = Math.max(0, this.lives - 1);
      this.combo = 0;
      this.multiplier = 1;
      this.comboTimer = 0;
      this.timeLeft = Math.max(0, this.timeLeft - 2);
      this.addPopup(box.x + box.size / 2, box.y, '−2 c', '#ff5c66');
      if (this.lives <= 0) {
        this.endGame();
      }
      return;
    }

    this.combo += 1;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    this.multiplier = Math.min(5, 1 + Math.floor(this.combo / 4));
    this.comboTimer = COMBO_WINDOW;

    if (box.kind === 'golden') {
      const points = 25 * this.multiplier;
      this.score += points;
      this.timeLeft = Math.min(99, this.timeLeft + 3);
      this.addPopup(box.x + box.size / 2, box.y, `+${points} · +3 c`, '#ffb020');
    } else {
      const points = 10 * this.multiplier;
      this.score += points;
      this.addPopup(box.x + box.size / 2, box.y, `+${points}`, '#22c55e');
    }
  }

  private addPopup(x: number, y: number, text: string, color: string): void {
    this.popups.push({ x, y, text, color, life: 0.9, max: 0.9 });
  }

  private endGame(): void {
    if (this.result) {
      return;
    }
    this.running = false;
    this.result = {
      score: this.score,
      maxCombo: this.maxCombo,
      level: this.level
    };
  }

  private resetPosition(): void {
    this.basket.x = this.width / 2;
    this.targetX = this.width / 2;
  }

  private clampBasket(x: number): number {
    const half = this.basket.width / 2;
    return Math.max(half + 10, Math.min(this.width - half - 10, x));
  }
}
