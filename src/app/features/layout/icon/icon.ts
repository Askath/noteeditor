import { Component, input } from '@angular/core';
import type { IconDefinition } from '@fortawesome/free-solid-svg-icons';

@Component({
  selector: 'app-icon',
  templateUrl: './icon.html',
  host: { class: 'block' },
})
export class Icon {
  readonly icon = input.required<IconDefinition>();
}
