import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { RewardTier } from '../../core/models';
import { REWARD_TIERS } from '../../core/rewards';
import { ScoreService } from '../../core/score.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [ButtonModule],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss'
})
export class HomeComponent {
  private readonly router = inject(Router);
  private readonly scores = inject(ScoreService);

  readonly best = signal(this.scores.best());
  readonly tiers: RewardTier[] = REWARD_TIERS;

  readonly steps = [
    {
      icon: 'pi pi-arrow-down',
      title: 'Ловите коробки',
      desc: 'Двигайте лоток мышью, пальцем или стрелками и не давайте коробкам падать мимо.'
    },
    {
      icon: 'pi pi-bolt',
      title: 'Собирайте комбо',
      desc: 'Серия точных ловель повышает множитель очков до ×5, а золотые коробки дают +3 секунды.'
    },
    {
      icon: 'pi pi-exclamation-triangle',
      title: 'Берегитесь брака',
      desc: 'Красные коробки отнимают жизнь и время. Три промаха — и раунд завершён.'
    }
  ];

  go(path: string): void {
    this.router.navigateByUrl(path);
  }
}
