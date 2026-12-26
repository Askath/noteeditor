import { folderPaths, groupFolders } from '../../projects/explorer-tree';
import type { Folder } from '../../../notes.types';
import { Component, computed, input, output } from '@angular/core';
import type { NoteSummary } from '../../../notes.types';

@Component({
  selector: 'app-sidebar',
  imports: [],
  host: {
    class:
      'relative shrink-0 overflow-hidden bg-sidebar transition-[width] duration-200 motion-reduce:transition-none',
    '[class.w-0]': '!expanded()',
    '[class.w-64]': 'expanded()',
  },
  templateUrl: './sidebar.html',
})
export class Sidebar {
  readonly projectName = input('');
  readonly folders = input<Folder[]>([]);
  readonly section = input('all');
  readonly favoriteCount = input(0);
  readonly targeted = input<string | null>();
  readonly sectionSelected = output<string>();
  readonly addFolder = output();
  readonly searchRequested = output();
  readonly projects = output();
  readonly over = output<{ event: DragEvent; id: string | null }>();
  readonly dropped = output<{ event: DragEvent; id: string | null }>();
  readonly leave = output();
  protected readonly paths = computed(() => {
    const counts = new Map<string, number>();
    for (const note of this.notes())
      counts.set(note.notebookId, (counts.get(note.notebookId) ?? 0) + 1);
    return Array.from(folderPaths(groupFolders(this.folders())), ([id, path]) => ({
      id,
      path,
      name: this.folders().find((f) => f.id === id)?.name ?? path,
      count: counts.get(id) ?? 0,
      depth: path.split('/').length - 1,
    }));
  });
  readonly isMac = input(false);
  readonly expanded = input(false);
  readonly notes = input<readonly NoteSummary[]>([]);
  readonly activeTag = input<string>();
  readonly settingsRequested = output();
  readonly noteSelected = output<string>();
  protected readonly recentFiles = computed(() =>
    [...this.notes()]
      .sort((a, b) => b.updatedAt - a.updatedAt || a.id.localeCompare(b.id))
      .slice(0, 5),
  );
  readonly tagSelected = output<string>();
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
    return [...counts.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key));
  });
}
