import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withInMemoryScrolling } from '@angular/router';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';
import { providePrimeNG } from 'primeng/config';
import { definePreset } from '@primeng/themes';
import Aura from '@primeng/themes/aura';

import { routes } from './app.routes';

const MospolyPreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '#fff1f4',
      100: '#ffe0e7',
      200: '#ffc2d1',
      300: '#ff94ab',
      400: '#ff5c7f',
      500: '#ec2550',
      600: '#d1103f',
      700: '#b00a34',
      800: '#8f0b30',
      900: '#7a0e2f',
      950: '#43000f'
    }
  }
});

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes, withInMemoryScrolling({ scrollPositionRestoration: 'top' })),
    provideAnimationsAsync(),
    providePrimeNG({
      theme: {
        preset: MospolyPreset,
        options: {
          darkModeSelector: '.app-dark',
          cssLayer: false
        }
      },
      ripple: true
    })
  ]
};
