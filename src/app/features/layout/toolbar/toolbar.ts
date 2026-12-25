import { PreviewZoom } from '../../preview/preview-zoom';
import { Component, inject, input, model, output } from '@angular/core';
import { ViewSwitcher, type ViewMode } from '../view-switcher/view-switcher';

@Component({
  selector: 'app-toolbar',
  imports: [ViewSwitcher],
  templateUrl: './toolbar.html',
})
export class Toolbar {
  protected readonly zoom = inject(PreviewZoom);
  readonly mode = model<ViewMode>('split');
  readonly dark = input(true);
  readonly savingTheme = input(false);
  readonly themeToggled = output();
  readonly newNote = output();
}
