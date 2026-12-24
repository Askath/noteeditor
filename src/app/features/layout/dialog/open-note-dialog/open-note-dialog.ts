import { Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import type { Explorer } from '../../../../notes.types';
import { Dialog } from '../dialog';

function matchRank(title: string, query: string): number {
  if (!query || title === query) return 0;
  if (title.startsWith(query)) return 1;
  if (title.includes(query)) return 2;

  let position = 0;
  for (const character of query) {
    position = title.indexOf(character, position);
    if (position === -1) return -1;
    position += character.length;
  }
  return 3;
}

@Component({
  selector: 'app-open-note-dialog',
  imports: [Dialog],
  templateUrl: './open-note-dialog.html',
})
export class OpenNoteDialog {
  readonly projectId = input<string>();
  readonly explorer = input.required<Explorer>();
  readonly selected = output<string>();
  readonly canceled = output();
  private readonly dialog = viewChild.required(Dialog);
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  protected readonly query = signal('');
  protected readonly activeIndex = signal(0);

  protected readonly notes = computed(() =>
    this.explorer().notes.filter((note) => note.projectId === this.projectId()),
  );

  private readonly folders = computed(
    () => new Map(this.explorer().folders.map((folder) => [folder.id, folder])),
  );

  protected readonly results = computed(() => {
    const query = this.query().trim().normalize('NFC').toLowerCase();
    return this.notes()
      .map((note) => ({ note, rank: matchRank(note.title.normalize('NFC').toLowerCase(), query) }))
      .filter(({ rank }) => rank >= 0)
      .sort((a, b) => a.rank - b.rank)
      .map(({ note }) => ({
        id: note.id,
        title: note.title,
        path: this.folderPath(note.notebookId),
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

  private folderPath(notebookId: string): string {
    const folders = this.folders();
    const names: string[] = [];
    let folder = folders.get(notebookId);
    while (folder) {
      names.push(folder.name);
      folder = folder.parentId === null ? undefined : folders.get(folder.parentId);
    }
    return names.length ? names.reverse().join(' / ') : 'Project root';
  }
}
