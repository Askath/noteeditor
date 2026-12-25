import {
  CdkVirtualScrollViewport,
  CdkFixedSizeVirtualScroll,
  CdkVirtualForOf,
} from '@angular/cdk/scrolling';
import { NOTE_LIBRARY } from '../../../../electron-api';
import { parseTagQuery } from '../../../tags/tag-query';
import { folderPaths, groupFolders } from '../../../projects/explorer-tree';
import {
  effect,
  Component,
  computed,
  inject,
  DestroyRef,
  linkedSignal,
  viewChildren,
  ElementRef,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import type { Explorer, BodyMatch } from '../../../../notes.types';
import { Dialog } from '../dialog';
import { rankNotes } from '../../../notes/note-search';

@Component({
  selector: 'app-open-note-dialog',
  imports: [Dialog, CdkVirtualScrollViewport, CdkFixedSizeVirtualScroll, CdkVirtualForOf],
  templateUrl: './open-note-dialog.html',
})
export class OpenNoteDialog {
  readonly projectId = input<string>();
  readonly explorer = input.required<Explorer>();
  private readonly library = inject(NOTE_LIBRARY);
  private readonly viewport = viewChild(CdkVirtualScrollViewport);
  private readonly options = viewChildren<ElementRef<HTMLElement>>('option');
  protected readonly activeId = computed(() => {
    const id = 'open-note-option-' + this.activeIndex().toString();
    return this.options().some((option) => option.nativeElement.id === id) ? id : null;
  });
  protected readonly rowHeight = 56;
  protected readonly trackNote = (_: number, note: { id: string }) => note.id;
  readonly selected = output<string>();
  readonly canceled = output();
  private readonly dialog = viewChild.required(Dialog);
  private readonly search = viewChild.required<ElementRef<HTMLInputElement>>('search');
  protected readonly query = signal('');
  private readonly requestedIndex = signal(0);
  protected readonly activeIndex = computed(() =>
    Math.min(this.requestedIndex(), this.results().length - 1),
  );
  private timer?: ReturnType<typeof setTimeout>;
  private generation = 0;
  private readonly hits = linkedSignal<BodyMatch[]>(() => {
    this.projectId();
    return [];
  });
  protected readonly pending = signal(false);
  protected readonly failed = signal(false);

  constructor() {
    effect(() => {
      const viewport = this.viewport();
      if (!viewport?.getViewportSize()) return;
      const top = this.activeIndex() * this.rowHeight;
      const offset = viewport.measureScrollOffset();
      if (top < offset) viewport.scrollToOffset(top);
      else if (top + this.rowHeight > offset + viewport.getViewportSize())
        viewport.scrollToOffset(top + this.rowHeight - viewport.getViewportSize());
    });
    inject(DestroyRef).onDestroy(() => {
      this.stopSearch();
    });
  }

  private stopSearch(): void {
    clearTimeout(this.timer);
    this.generation++;
    this.pending.set(false);
  }

  protected readonly notes = computed(() =>
    this.explorer().notes.filter((note) => note.projectId === this.projectId()),
  );

  protected readonly paths = computed(() => folderPaths(groupFolders(this.explorer().folders)));

  protected readonly results = computed(() => rankNotes(this.notes(), this.hits(), this.query()));

  get open(): boolean {
    return this.dialog().open;
  }

  show(): void {
    this.updateQuery('');
    this.dialog().show();
    this.viewport()?.checkViewportSize();
    this.search().nativeElement.focus();
  }

  protected updateQuery(query: string): void {
    this.stopSearch();
    this.failed.set(false);
    this.hits.set([]);
    if (this.viewport()?.measureScrollOffset()) this.viewport()?.scrollToIndex(0);
    this.query.set(query);
    this.requestedIndex.set(0);
    const projectId = this.projectId();
    const text = parseTagQuery(query).text;
    if (!projectId || !text || !this.library) return;
    const generation = this.generation;
    this.pending.set(true);
    const current = () => generation === this.generation && projectId === this.projectId();
    this.timer = setTimeout(() => {
      this.library
        ?.searchNoteBodies({ projectId, query: text })
        .then(
          (hits) => {
            if (current()) this.hits.set(hits);
          },
          () => {
            if (current()) this.failed.set(true);
          },
        )
        .finally(() => {
          if (generation === this.generation) this.pending.set(false);
        });
    }, 75);
  }

  protected choose(id: string): void {
    this.stopSearch();
    this.dialog().close();
    this.selected.emit(id);
  }

  protected cancel(): void {
    this.stopSearch();
    this.dialog().close();
    this.canceled.emit();
  }

  protected handleKey(event: KeyboardEvent): void {
    if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
      return;
    const results = this.results();
    if (!results.length && !this.pending()) return;
    const index = this.activeIndex();

    if (event.key === 'Enter' && results[index]) {
      event.preventDefault();
      this.choose(results[index].id);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const current = results.length ? index : this.requestedIndex();
      const next = Math.max(0, current + direction);
      this.requestedIndex.set(results.length ? Math.min(results.length - 1, next) : next);
    }
  }
}
