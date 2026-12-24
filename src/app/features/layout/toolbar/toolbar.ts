import { Component, model } from '@angular/core';
import { ViewSwitcher, type ViewMode } from '../view-switcher/view-switcher';

@Component({
  selector: 'app-toolbar',
  imports: [ViewSwitcher],
  templateUrl: './toolbar.html',
})
export class Toolbar {
  readonly mode = model<ViewMode>('split');
}
