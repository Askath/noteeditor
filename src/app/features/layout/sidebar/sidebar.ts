import { Icon } from '../icon/icon';
import { faGear, faFileLines } from '@fortawesome/free-solid-svg-icons';
import { TagPill } from '../../tags/tag-pill';
import { Component, computed, input, output } from '@angular/core';
import type { NoteSummary } from '../../../notes.types';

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
  readonly notes = input<readonly NoteSummary[]>([]);
  readonly activeTag = input<string>();
  readonly settingsRequested = output();
  readonly noteSelected = output<string>();
  readonly tagSelected = output<string>();
  protected readonly recentFiles = computed(() =>
    [...this.notes()]
      .sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id))
      .slice(0, 5),
  );
  protected readonly commonTags = computed(() => {
    const counts = new Map<string, { key: string; name: string; count: number }>();
    for (const note of this.notes()) {
      for (const name of note.tags) {
        const key = name.toLowerCase();
        const tag = counts.get(key);
        if (tag) tag.count += 1;
        else counts.set(key, { key, name, count: 1 });
      }
    }
    return [...counts.values()]
      .sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))
      .slice(0, 6);
  });
}
