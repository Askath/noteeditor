import type { NoteLibrary } from './notes.types';
import { inject, InjectionToken } from '@angular/core';

export const ELECTRON_API = new InjectionToken<Window['electronAPI']>('Electron preload API', {
  factory: () => window.electronAPI,
});

export const NOTE_LIBRARY = new InjectionToken<NoteLibrary | undefined>('Note library', {
  factory: () => inject(ELECTRON_API),
});
