import { Component, input } from '@angular/core';

@Component({
  selector: 'app-footer',
  host: { class: 'shrink-0' },
  templateUrl: './footer.html',
})
export class Footer {
  readonly dirty = input(false);
  readonly saved = input(false);
  readonly words = input(0);
  readonly position = input('');
}
