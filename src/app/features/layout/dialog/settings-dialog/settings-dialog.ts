import { themes } from '../../../../themes/themes';
import { Component, inject, computed, ElementRef, output, signal, viewChild } from '@angular/core';
import type { EditorPreferences } from '../../../../notes.types';
import { Dialog } from '../dialog';
import {
  defaultEditorPreferences,
  fontName,
  EditorSettings,
} from '../../../editor/editor-preferences';

@Component({
  selector: 'app-settings-dialog',
  imports: [Dialog],
  templateUrl: './settings-dialog.html',
})
export class SettingsDialog {
  readonly saved = output<EditorPreferences>();
  readonly dismissed = output();

  private readonly dialog = viewChild.required(Dialog);
  private readonly fontPage = viewChild.required<ElementRef<HTMLButtonElement>>('fontPage');
  protected readonly themes = themes;
  protected readonly fonts = signal<string[]>([]);
  protected readonly fontError = signal(false);
  protected readonly page = signal<'font' | 'theme'>('font');
  protected readonly fontFamily = signal('');
  protected readonly fontSize = signal(String(defaultEditorPreferences.fontSize));
  protected readonly theme = signal('dark');
  private readonly settings = inject(EditorSettings);
  protected readonly saving = this.settings.saving;
  protected readonly error = signal('');
  protected readonly validSize = computed(() => {
    const size = Number(this.fontSize());
    return Number.isInteger(size) && size >= 10 && size <= 32;
  });

  get open(): boolean {
    return this.dialog().open;
  }

  show(preferences: EditorPreferences): void {
    this.page.set('font');
    this.theme.set(preferences.theme ?? 'dark');
    this.fontFamily.set(fontName(preferences.fontFamily));
    void this.loadFonts();
    this.fontSize.set(String(preferences.fontSize));
    this.error.set('');
    this.dialog().show();
    this.fontPage().nativeElement.focus();
  }

  private async loadFonts(): Promise<void> {
    this.fontError.set(false);
    try {
      const browser = window as Window & {
        queryLocalFonts?: () => Promise<{ family: string }[]>;
      };
      const faces = await browser.queryLocalFonts?.();
      const names = new Set(faces?.map(({ family }) => family));
      this.fonts.set([...names].sort((a, b) => a.localeCompare(b)));
      this.fontError.set(!names.size);
    } catch {
      this.fontError.set(true);
    }
  }

  protected cancel(): void {
    this.dialog().close();
    this.dismissed.emit();
  }

  protected async save(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    if (this.saving() || !this.validSize()) return;
    const preferences: EditorPreferences = {
      fontFamily: this.fontFamily() ? `local:${this.fontFamily()}` : 'default',
      fontSize: Number(this.fontSize()),
      theme: this.theme(),
    };
    this.error.set('');
    try {
      await this.settings.save(preferences);
      this.dialog().close();
      this.saved.emit(preferences);
    } catch {
      this.error.set('Could not save settings. Try again.');
    }
  }
}
