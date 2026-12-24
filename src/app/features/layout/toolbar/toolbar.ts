import { Icon } from '../icon/icon';
import { faPlus, faSun, faMoon } from '@fortawesome/free-solid-svg-icons';
import { Component, input, model, output } from '@angular/core';
import { ViewSwitcher, type ViewMode } from '../view-switcher/view-switcher';

@Component({
  selector: 'app-toolbar',
  imports: [Icon, ViewSwitcher],
  templateUrl: './toolbar.html',
})
export class Toolbar {
  protected readonly faPlus = faPlus;
  protected readonly faSun = faSun;
  protected readonly faMoon = faMoon;
  readonly mode = model<ViewMode>('split');
  readonly dark = input(true);
  readonly savingTheme = input(false);
  readonly themeToggled = output();
  readonly newNote = output();
}
