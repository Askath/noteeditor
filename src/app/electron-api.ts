import { InjectionToken } from '@angular/core';

export const ELECTRON_API = new InjectionToken<Window['electronAPI']>('Electron preload API', {
  factory: () => window.electronAPI,
});
