export type BoxKind = 'good' | 'golden' | 'bomb';

export interface FallingBox {
  id: number;
  x: number;
  y: number;
  size: number;
  vy: number;
  kind: BoxKind;
  rot: number;
  vrot: number;
}

export interface Basket {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Popup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  max: number;
}

export interface GameResult {
  score: number;
  maxCombo: number;
  level: number;
}

export interface ScoreEntry {
  name: string;
  score: number;
  combo: number;
  date: string;
}

export interface RewardTier {
  minScore: number;
  title: string;
  desc: string;
  icon: string;
  accent: string;
}
