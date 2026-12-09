import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./pages/home/home.component').then((m) => m.HomeComponent),
    title: 'Коробочки — Московский Политех'
  },
  {
    path: 'play',
    loadComponent: () => import('./pages/play/play.component').then((m) => m.PlayComponent),
    title: 'Играть — Коробочки'
  },
  {
    path: 'leaderboard',
    loadComponent: () =>
      import('./pages/leaderboard/leaderboard.component').then((m) => m.LeaderboardComponent),
    title: 'Лидеры — Коробочки'
  },
  {
    path: 'about',
    loadComponent: () => import('./pages/about/about.component').then((m) => m.AboutComponent),
    title: 'О кейсе — Коробочки'
  },
  { path: '**', redirectTo: '' }
];
