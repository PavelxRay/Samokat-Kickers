import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [ButtonModule],
  templateUrl: './about.component.html',
  styleUrl: './about.component.scss'
})
export class AboutComponent {
  private readonly router = inject(Router);

  readonly mechanics = [
    { icon: 'pi pi-clock', title: 'Короткая сессия', desc: 'Раунд длится 60 секунд — идеальный формат для мобильного перерыва.' },
    { icon: 'pi pi-bolt', title: 'Комбо и множитель', desc: 'Серия точных ловель повышает множитель очков до ×5.' },
    { icon: 'pi pi-exclamation-triangle', title: 'Риск и награда', desc: 'Золотые коробки дают бонус, красный брак отнимает жизнь и время.' },
    { icon: 'pi pi-gift', title: 'Прогрессия наградами', desc: 'Очки конвертируются в бонусы столовой и мерч-магазина.' },
    { icon: 'pi pi-trophy', title: 'Соревнование', desc: 'Таблица лидеров и личный рекорд мотивируют вернуться.' }
  ];

  readonly stack = [
    { name: 'Angular 18', desc: 'standalone-компоненты, сигналы, ленивые маршруты' },
    { name: 'PrimeNG', desc: 'кнопки, таблица лидеров, прогресс-бар, поля ввода' },
    { name: 'PrimeFlex', desc: 'адаптивная сетка и утилиты раскладки' },
    { name: 'Canvas 2D', desc: 'рендер игрового поля и анимаций в реальном времени' },
    { name: 'localStorage', desc: 'локальное хранение рекордов и таблицы лидеров' }
  ];

  go(path: string): void {
    this.router.navigateByUrl(path);
  }
}
