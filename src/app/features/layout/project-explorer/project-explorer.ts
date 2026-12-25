import { Icon } from '../icon/icon';
import { TagPill } from '../../tags/tag-pill';
import { DatePipe, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  faArrowDownWideShort,
  faChevronRight,
  faFileLines,
  faFolder,
  faFolderOpen,
  faFolderPlus,
} from '@fortawesome/free-solid-svg-icons';
import type { Explorer, ExplorerSort, Folder, NoteSummary } from '../../../notes.types';
import { Dialog } from '../dialog/dialog';
import { noteHasTags, parseTagQuery } from '../../tags/tag-query';

type ExplorerAction =
  { kind: 'create'; parentId: string | null } | { kind: 'move'; note: NoteSummary };

const alphabetic = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
const noteDragType = 'application/x-noteeditor-note';

@Component({
  selector: 'app-project-explorer',
  imports: [Icon, DatePipe, Dialog, NgTemplateOutlet, TagPill],
  templateUrl: './project-explorer.html',
  host: {
    class: 'shrink-0 border-gray-200',
    '[class]': 'visible() ? "w-56 border-r lg:w-64" : "w-0"',
  },
})
export class ProjectExplorer {
  readonly visible = input(true);
  readonly projectName = input('');
  readonly projectId = input<string>();
  readonly explorer = input<Explorer>({ notes: [], folders: [], sort: 'recent' });
  readonly activeNoteId = input<string>();
  readonly tagFilter = input<string>();
  readonly tagFilterCleared = output();
  readonly tagFilterChanged = output<string>();
  readonly noteSelected = output<string>();
  readonly explorerChanged = output();
  readonly actionClosed = output();

  private readonly api = window.electronAPI;
  private readonly injector = inject(Injector);
  private readonly dialog = viewChild.required(Dialog);
  private readonly dialogInput = viewChild<ElementRef<HTMLElement>>('dialogInput');
  private readonly rootButton = viewChild.required<ElementRef<HTMLButtonElement>>('rootButton');
  private readonly sortButton = viewChild.required<ElementRef<HTMLButtonElement>>('sortButton');
  private readonly newFolderButton =
    viewChild.required<ElementRef<HTMLButtonElement>>('newFolderButton');
  private readonly draggedNote = signal<NoteSummary | undefined>(undefined);

  protected readonly icons = {
    create: faFolderPlus,
    sort: faArrowDownWideShort,
    folder: faFolder,
    openFolder: faFolderOpen,
    chevron: faChevronRight,
    note: faFileLines,
  };
  protected readonly sortOpen = signal(false);
  protected readonly selectedFolder = linkedSignal({
    source: this.projectId,
    computation: (): string | null => null,
  });
  protected readonly expanded = linkedSignal({
    source: this.projectId,
    computation: () => new Set<string>(),
  });
  protected readonly dropTarget = signal<string | null | undefined>(undefined);
  protected readonly action = signal<ExplorerAction | undefined>(undefined);
  protected readonly error = signal('');
  protected readonly pending = signal(false);
  protected readonly queryTags = computed(() => parseTagQuery(this.tagFilter() ?? '').tags);

  protected readonly foldersByParent = computed(() => {
    const groups = new Map<string | null, Folder[]>();
    const folders = [...this.explorer().folders].sort((a, b) => alphabetic.compare(a.name, b.name));
    for (const folder of folders) {
      const siblings = groups.get(folder.parentId);
      if (siblings) siblings.push(folder);
      else groups.set(folder.parentId, [folder]);
    }
    return groups;
  });

  protected readonly notesByFolder = computed(() => {
    const { notes, sort } = this.explorer();
    const queryTags = this.queryTags();
    const visibleNotes = queryTags.length
      ? notes.filter(({ tags }) => noteHasTags(tags, queryTags))
      : notes;
    const groups = new Map<string | null, NoteSummary[]>();
    const byName = (a: NoteSummary, b: NoteSummary) =>
      alphabetic.compare(a.title, b.title) || a.id.localeCompare(b.id);
    for (const note of [...visibleNotes].sort(
      (a, b) => (sort === 'recent' ? b.updatedAt - a.updatedAt : 0) || byName(a, b),
    )) {
      const folder =
        queryTags.length || note.notebookId === this.projectId() ? null : note.notebookId;
      const siblings = groups.get(folder);
      if (siblings) siblings.push(note);
      else groups.set(folder, [note]);
    }
    return groups;
  });

  protected readonly folderChoices = computed(() => {
    const choices: { id: string; path: string }[] = [];
    const children = this.foldersByParent();
    function visit(parent: string | null, prefix: string) {
      for (const child of children.get(parent) ?? []) {
        const path = prefix ? `${prefix} / ${child.name}` : child.name;
        choices.push({ id: child.id, path });
        visit(child.id, path);
      }
    }
    visit(null, '');
    return choices;
  });

  protected readonly destination = computed(() => {
    const action = this.action();
    return action?.kind === 'move' && action.note.notebookId !== this.projectId()
      ? action.note.notebookId
      : '';
  });

  get actionOpen(): boolean {
    return this.action() !== undefined;
  }

  protected selectFolder(folderId: string | null): void {
    this.selectedFolder.set(folderId);
    if (folderId === null) return;
    this.expanded.update((current) => {
      const expanded = new Set(current);
      if (!expanded.delete(folderId)) expanded.add(folderId);
      return expanded;
    });
  }

  protected closeSort(): void {
    this.sortOpen.set(false);
    this.sortButton().nativeElement.focus();
  }

  protected clearTagFilter(): void {
    this.tagFilterCleared.emit();
    this.sortButton().nativeElement.focus();
  }

  protected updateTagFilter(query: string): void {
    this.tagFilterChanged.emit(query);
  }

  protected async sortNotes(sort: ExplorerSort): Promise<void> {
    const projectId = this.projectId();
    if (!this.api || !projectId || this.pending()) return;
    this.pending.set(true);
    this.error.set('');
    try {
      await this.api.setExplorerSort(projectId, sort);
      this.explorerChanged.emit();
    } catch {
      this.error.set('Could not change the sort order.');
    } finally {
      this.pending.set(false);
      this.closeSort();
    }
  }

  showMove(note: NoteSummary): void {
    this.showAction({ kind: 'move', note });
  }

  protected async showNoteContextMenu(event: Event, noteId: string): Promise<void> {
    event.preventDefault();
    if (!this.api || this.pending() || this.actionOpen) return;
    try {
      await this.api.showNoteContextMenu(noteId);
    } catch {
      this.error.set('Could not open the note menu.');
    }
  }

  protected showAction(action: ExplorerAction): void {
    if (this.pending() || this.actionOpen) return;
    this.action.set(action);
    this.error.set('');
    afterNextRender(
      () => {
        this.dialog().show();
        this.dialogInput()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  protected clearAction(): void {
    this.action.set(undefined);
    this.error.set('');
    this.actionClosed.emit();
  }

  protected cancelAction(): void {
    this.dialog().close();
    this.clearAction();
  }

  protected async submitAction(event: Event, value: string): Promise<void> {
    event.preventDefault();
    const action = this.action();
    const projectId = this.projectId();
    if (!action || !this.api || !projectId || this.pending()) return;
    if (action.kind === 'move') {
      if (await this.moveNote(action.note, value || null)) {
        this.cancelAction();
        if (this.visible()) {
          const target = this.tagFilter() ? this.sortButton() : this.rootButton();
          target.nativeElement.focus();
        }
      }
      return;
    }

    const name = value.trim();
    if (!name) {
      this.error.set('Enter a folder name.');
      return;
    }
    this.pending.set(true);
    this.error.set('');
    try {
      const folder = await this.api.createFolder(projectId, name, action.parentId);
      this.revealFolder(folder.parentId);
      this.selectedFolder.set(folder.id);
      this.explorerChanged.emit();
      this.cancelAction();
      this.newFolderButton().nativeElement.focus();
    } catch (error) {
      this.error.set(
        error instanceof Error && error.message.includes('A folder with that name already exists')
          ? 'A folder with that name already exists.'
          : 'Could not create the folder.',
      );
    } finally {
      this.pending.set(false);
    }
  }

  protected startDrag(event: DragEvent, note: NoteSummary): void {
    if (!event.dataTransfer || this.pending()) {
      event.preventDefault();
      return;
    }
    event.dataTransfer.setData(noteDragType, note.id);
    event.dataTransfer.effectAllowed = 'move';
    this.draggedNote.set(note);
  }

  protected dragOver(event: DragEvent, folderId: string | null): void {
    const note = this.draggedNote();
    const data = event.dataTransfer;
    if (
      !note ||
      !data?.types.includes(noteDragType) ||
      this.pending() ||
      (folderId ?? this.projectId()) === note.notebookId
    )
      return;
    event.preventDefault();
    data.dropEffect = 'move';
    this.dropTarget.set(folderId);
  }

  protected endDrag(): void {
    this.draggedNote.set(undefined);
    this.dropTarget.set(undefined);
  }

  protected async dropNote(event: DragEvent, folderId: string | null): Promise<void> {
    const note = this.draggedNote();
    if (
      !note ||
      this.dropTarget() !== folderId ||
      event.dataTransfer?.getData(noteDragType) !== note.id
    )
      return;
    event.preventDefault();
    this.endDrag();
    await this.moveNote(note, folderId);
  }

  private async moveNote(note: NoteSummary, folderId: string | null): Promise<boolean> {
    const projectId = this.projectId();
    if (!this.api || !projectId || note.projectId !== projectId || this.pending()) return false;
    if ((folderId ?? projectId) === note.notebookId) return true;
    this.pending.set(true);
    this.error.set('');
    try {
      await this.api.moveNote(projectId, note.id, folderId);
      this.revealFolder(folderId);
      this.explorerChanged.emit();
      return true;
    } catch {
      this.error.set('Could not move the note.');
      return false;
    } finally {
      this.pending.set(false);
    }
  }

  private revealFolder(folderId: string | null): void {
    const folders = this.explorer().folders;
    const expanded = new Set(this.expanded());
    while (folderId !== null) {
      expanded.add(folderId);
      folderId = folders.find((folder) => folder.id === folderId)?.parentId ?? null;
    }
    this.expanded.set(expanded);
  }
}
