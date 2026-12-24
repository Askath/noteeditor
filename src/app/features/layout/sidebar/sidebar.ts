import { Icon } from '../icon/icon';
import { faGear, faFileLines } from '@fortawesome/free-solid-svg-icons';
import { TagPill } from '../../tags/tag-pill';
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-sidebar',
  imports: [Icon, TagPill],
  host: {
    class:
      'relative shrink-0 overflow-hidden bg-sidebar transition-[width] duration-200 motion-reduce:transition-none',
    '[class.w-0]': '!expanded()',
    '[class.w-64]': 'expanded()',
  },
  templateUrl: './sidebar.html',
})
export class Sidebar {
  protected readonly faGear = faGear;
  protected readonly faFileLines = faFileLines;
  readonly isMac = input(false);
  readonly expanded = input(false);
  readonly settingsRequested = output();
  protected readonly recentFiles = ['Meeting notes', 'Project plan'];
  protected readonly commonTags = ['Ideas', 'Work'];
}
