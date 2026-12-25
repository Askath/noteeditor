import { folderPaths, groupFolders } from '../../../projects/explorer-tree';
import { Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import type { Explorer, SearchableNote } from '../../../../notes.types';
import { Dialog } from '../dialog';
import { rankNotes } from '../../../notes/note-search';

@Component({
  selector: 'app-open-note-dialog',
  imports: [Dialog],
  templateUrl: './open-note-dialog.html',
})
export class OpenNoteDialog {
  readonly projectId = input<string>();
  readonly explorer = input.required<Explorer>();
  readonly searchableNotes = input<readonly SearchableNote[]>([]);
  readonly selected = output<string>();
  readonly canceled = output();
  private readonly dialog = viewChild.required(Dialog);
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  protected readonly query = signal('');
  protected readonly activeIndex = signal(0);
  private readonly searchableBodies = computed(
    () => new Map(this.searchableNotes().map(({ id, body }) => [id, body])),
  );

  protected readonly notes = computed(() =>
    this.explorer().notes.filter((note) => note.projectId === this.projectId()),
  );

  private readonly paths = computed(() => folderPaths(groupFolders(this.explorer().folders)));

  protected readonly results = computed(() => {
    return rankNotes(this.notes(), this.searchableBodies(), this.query()).map((note) => ({
      id: note.id,
      title: note.title,
      path: this.paths().get(note.notebookId) ?? 'Project root',
    }));
  });

  get open(): boolean {
    return this.dialog().open;
  }

  show(): void {
    this.updateQuery('');
    this.dialog().show();
    this.search().nativeElement.focus();
  }

  protected updateQuery(query: string): void {
    this.query.set(query);
    this.activeIndex.set(0);
  }

  protected choose(id: string): void {
    this.dialog().close();
    this.selected.emit(id);
  }

  protected cancel(): void {
    this.dialog().close();
    this.canceled.emit();
  }

  protected handleKey(event: KeyboardEvent): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const results = this.results();
    if (!results.length) return;
    const index = this.activeIndex();

    if (event.key === 'Enter' && results[index]) {
      event.preventDefault();
      this.choose(results[index].id);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const next = Math.max(0, Math.min(results.length - 1, index + direction));
      this.activeIndex.set(next);
      this.search()
        .nativeElement.ownerDocument.getElementById(`open-note-option-${next.toString()}`)
        ?.scrollIntoView({ block: 'nearest' });
    }
  }
}
