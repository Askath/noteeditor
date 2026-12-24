import { faGear } from '@fortawesome/free-solid-svg-icons';
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-sidebar',
  host: {
    class:
      'relative shrink-0 overflow-hidden bg-gray-900 transition-[width] duration-200 motion-reduce:transition-none',
    '[class.w-0]': '!expanded()',
    '[class.w-64]': 'expanded()',
  },
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly isMac = input(false);
  readonly expanded = input(false);
  readonly settingsRequested = output();
  protected readonly gear = faGear.icon;
  protected readonly recentFiles = ['Meeting notes', 'Project plan'];
  protected readonly commonTags = ['Ideas', 'Work'];
}
