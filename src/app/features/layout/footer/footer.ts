import { Component, input, output } from '@angular/core';

@Component({
  selector: 'app-footer',
  host: { class: 'shrink-0' },
  templateUrl: './footer.html',
})
export class Footer {
  readonly explorerOpen = input(false);
  readonly explorerToggled = output();
}
