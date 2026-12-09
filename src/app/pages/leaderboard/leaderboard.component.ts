import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { ScoreEntry } from '../../core/models';
import { ScoreService } from '../../core/score.service';

@Component({
  selector: 'app-leaderboard',
  standalone: true,
  imports: [ButtonModule, TableModule],
  templateUrl: './leaderboard.component.html',
  styleUrl: './leaderboard.component.scss'
})
export class LeaderboardComponent {
  private readonly router = inject(Router);
  private readonly scores = inject(ScoreService);

  readonly entries = signal<ScoreEntry[]>(this.scores.list());

  go(path: string): void {
    this.router.navigateByUrl(path);
  }

  clear(): void {
    this.scores.clear();
    this.entries.set([]);
  }
}
