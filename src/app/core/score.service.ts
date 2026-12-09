import { Injectable } from '@angular/core';
import { ScoreEntry } from './models';

@Injectable({ providedIn: 'root' })
export class ScoreService {
  private readonly key = 'mospoly-boxes:scores';
  private readonly limit = 20;

  list(): ScoreEntry[] {
    try {
      const raw = localStorage.getItem(this.key);
      if (!raw) {
        return [];
      }
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return (parsed as ScoreEntry[]).sort((a, b) => b.score - a.score);
    } catch {
      return [];
    }
  }

  best(): number {
    const list = this.list();
    return list.length ? list[0].score : 0;
  }

  add(entry: ScoreEntry): void {
    const list = [...this.list(), entry].sort((a, b) => b.score - a.score).slice(0, this.limit);
    this.safeSet(list);
  }

  clear(): void {
    try {
      localStorage.removeItem(this.key);
    } catch {
      /* ignore */
    }
  }

  private safeSet(list: ScoreEntry[]): void {
    try {
      localStorage.setItem(this.key, JSON.stringify(list));
    } catch {
      /* ignore */
    }
  }
}
