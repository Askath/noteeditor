import { DatePipe } from '@angular/common';
import { Component, input, output } from '@angular/core';
import type { NoteSummary } from '../../../notes.types';

@Component({
  selector: 'app-project-explorer',
  imports: [DatePipe],
  templateUrl: './project-explorer.html',
  host: { class: 'w-56 shrink-0 border-r border-gray-200 lg:w-64' },
})
export class ProjectExplorer {
  readonly projectName = input('');
  readonly notes = input<NoteSummary[]>([]);
  readonly activeNoteId = input<string>();
  readonly noteSelected = output<string>();
}
