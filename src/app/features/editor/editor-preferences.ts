import { computed, inject, Service, signal } from '@angular/core';
import { ELECTRON_API } from '../../electron-api';
import { resolveTheme } from '../../themes/themes';
import type { EditorPreferences } from '../../notes.types';

export function fontName(id: EditorPreferences['fontFamily']): string {
  switch (id) {
    case 'default':
      return '';
    case 'menlo':
      return 'Menlo';
    case 'consolas':
      return 'Consolas';
    case 'courier-new':
      return 'Courier New';
    default:
      return id.slice(6);
  }
}

export const defaultEditorPreferences: EditorPreferences = {
  fontFamily: 'default',
  fontSize: 14,
  theme: 'dark',
};

@Service()
export class EditorSettings {
  private readonly api = inject(ELECTRON_API);
  private readonly value = signal(defaultEditorPreferences);
  readonly current = this.value.asReadonly();
  readonly dark = computed(() => resolveTheme(this.current().theme).dark);
  readonly saving = signal(false);
  readonly ready = this.load().catch(() => false);

  private async load(): Promise<boolean> {
    const preferences = await this.api?.getEditorPreferences();
    if (preferences) this.value.set(preferences);
    return true;
  }

  async toggleTheme(): Promise<void> {
    await this.ready;
    if (!this.saving())
      await this.save({ ...this.current(), theme: this.dark() ? 'light' : 'dark' });
  }

  async save(preferences: EditorPreferences): Promise<void> {
    this.saving.set(true);
    try {
      await this.api?.saveEditorPreferences(preferences);
      this.value.set(preferences);
    } finally {
      this.saving.set(false);
    }
  }
}
