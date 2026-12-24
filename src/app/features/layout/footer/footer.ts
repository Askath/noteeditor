import { Icon } from '../icon/icon';
import { faFolderTree } from '@fortawesome/free-solid-svg-icons';
import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-footer',
  host: { class: 'shrink-0' },
  imports: [Icon],
  templateUrl: './footer.html',
})
export class Footer {
  protected readonly faFolderTree = faFolderTree;
  readonly explorerOpen = input(false);
  readonly explorerToggled = output();
}
