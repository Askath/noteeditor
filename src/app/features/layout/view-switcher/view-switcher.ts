import { Icon } from '../icon/icon';
import { faPen, faFilePen, faBookOpen } from '@fortawesome/free-solid-svg-icons';
import { Component, model } from '@angular/core';

export type ViewMode = 'editor' | 'split' | 'preview';

@Component({
  selector: 'app-view-switcher',
  imports: [Icon],
  templateUrl: './view-switcher.html',
})
export class ViewSwitcher {
  protected readonly faPen = faPen;
  protected readonly faFilePen = faFilePen;
  protected readonly faBookOpen = faBookOpen;
  readonly mode = model<ViewMode>('split');
}
