import { PaneHandle } from './features/layout/pane-handle';
import { Editor } from './features/editor/editor';
import { TagPill } from './features/tags/tag-pill';
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  inject,
  DestroyRef,
  signal,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { Sidebar } from './features/layout/sidebar/sidebar';
import { Footer } from './features/layout/footer/footer';
import { Toolbar } from './features/layout/toolbar/toolbar';
import type { ViewMode } from './features/layout/view-switcher/view-switcher';
import { Dialog } from './features/layout/dialog/dialog';
import { SaveDialog } from './features/layout/dialog/save-dialog/save-dialog';
import { UnsavedDialog } from './features/layout/dialog/unsaved-dialog/unsaved-dialog';
import { resolveTheme } from './themes/themes';
import { ImportDialog } from './features/layout/dialog/import-dialog/import-dialog';
import { EditorSettings } from './features/editor/editor-preferences';
import { NativeRequests } from './native-requests';
import { ELECTRON_API, NOTE_LIBRARY } from './electron-api';
import { SettingsDialog } from './features/layout/dialog/settings-dialog/settings-dialog';
import { OpenNoteDialog } from './features/layout/dialog/open-note-dialog/open-note-dialog';
import { ProjectDialog } from './features/layout/dialog/project-dialog/project-dialog';
import { ProjectExplorer } from './features/layout/project-explorer/project-explorer';
import { ProjectLibrary } from './features/projects/project-library';
import type { Note, ProjectAction } from './notes.types';
import { formatTagQuery, parseTagQuery } from './features/tags/tag-query';
import {
  NoteSession,
  decideSwitch,
  type EditorAction,
  type SwitchEvent,
} from './features/notes/note-session';

@Component({
  selector: 'app-root',
  host: { id: 'workspace' },
  providers: [NativeRequests],
  imports: [
    Sidebar,
    PaneHandle,
    TagPill,
    Footer,
    Toolbar,
    Editor,
    Dialog,
    SaveDialog,
    UnsavedDialog,
    ImportDialog,
    ProjectDialog,
    OpenNoteDialog,
    SettingsDialog,
    ProjectExplorer,
  ],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements AfterViewInit {
  protected readonly editor = viewChild(Editor);
  private readonly conflictDialog = viewChild.required<Dialog>('conflict');
  private readonly saveDialog = viewChild.required(SaveDialog);
  private readonly unsavedDialog = viewChild.required(UnsavedDialog);
  private readonly importDialog = viewChild.required(ImportDialog);
  private readonly settingsDialog = viewChild.required(SettingsDialog);
  private readonly openNoteDialog = viewChild<OpenNoteDialog>('quickOpen');
  private initialSearch = '';
  private readonly openRequested = signal(false);
  private readonly showWhenReady = effect(() => {
    const dialog = this.openNoteDialog();
    if (dialog && this.openRequested()) {
      this.openRequested.set(false);
      dialog.show(this.initialSearch);
    }
  });
  protected readonly projectDialog = viewChild.required(ProjectDialog);
  protected readonly projectExplorer = viewChild.required(ProjectExplorer);
  private readonly api = inject(ELECTRON_API);
  protected readonly settings = inject(EditorSettings);
  private readonly appearanceEffect = effect(() => {
    const theme = resolveTheme(this.settings.current().theme);
    document.documentElement.dataset['theme'] = theme.id;
  });
  private readonly native = inject(NativeRequests);
  private readonly lifetime = inject(DestroyRef);
  protected readonly session = inject(NoteSession);
  private operation: 'idle' | 'saving' | 'switching' = 'idle';
  private readonly notes = inject(NOTE_LIBRARY);
  private pendingAction?: EditorAction;
  protected readonly library = inject(ProjectLibrary);
  protected readonly explorerOpen = signal(window.innerWidth >= 1000);
  protected readonly section = linkedSignal({
    source: this.library.projectId,
    computation: () => 'all',
  });
  protected readonly favoriteIds = signal(this.loadIds('favorites'));
  protected readonly pinned = signal(this.loadIds('pins'));
  protected readonly current = computed(() =>
    this.library.explorer().notes.find((n) => n.id === this.session.id()),
  );
  protected readonly favoriteCount = computed(
    () => this.library.explorer().notes.filter((n) => this.favoriteIds().has(n.id)).length,
  );
  protected readonly scopeTitle = computed(() => {
    const tag = this.activeTag();
    if (tag) return '#' + tag;
    const key = this.section();
    if (key === 'recent') return 'Recent';
    if (key === 'favorites') return 'Favorites';
    return this.library.explorer().folders.find((f) => f.id === key)?.name ?? 'All notes';
  });
  private loadIds(key: string): Set<string> {
    try {
      const ids: unknown = JSON.parse(localStorage.getItem('notebooks.' + key) ?? '[]');
      return new Set(
        Array.isArray(ids) ? ids.filter((id): id is string => typeof id === 'string') : [],
      );
    } catch {
      return new Set();
    }
  }
  protected toggleFavorite(key: 'favorites' | 'pins' = 'favorites'): void {
    const collection = key === 'favorites' ? this.favoriteIds : this.pinned;
    const id = this.session.id();
    if (!id) return;
    const ids = new Set(collection());
    if (!ids.delete(id)) ids.add(id);
    collection.set(ids);
    try {
      localStorage.setItem('notebooks.' + key, JSON.stringify([...ids]));
    } catch {
      this.warning.set('Could not save this preference.');
    }
  }
  protected selectSection(key: string): void {
    this.tagFilter.set('');
    this.section.set(key);
    this.explorerOpen.set(true);
    this.projectExplorer().selectedFolder.set(
      this.library.explorer().folders.some((f) => f.id === key) ? key : null,
    );
  }
  protected createFolder(): void {
    this.explorerOpen.set(true);
    this.projectExplorer().createFolder();
  }
  protected moveCurrent(): void {
    const note = this.current();
    if (note) this.projectExplorer().showMove(note);
  }

  protected readonly tagFilter = linkedSignal({
    source: this.library.projectId,
    computation: (): string | undefined => undefined,
  });
  protected readonly activeTag = computed(() => {
    const { tags, text } = parseTagQuery(this.tagFilter() ?? '');
    return tags.length === 1 && !text ? tags[0] : undefined;
  });
  protected readonly sidebarOpen = signal(window.innerWidth >= 1100);

  protected readonly error = signal('');
  protected readonly warning = signal('');
  protected readonly notices = [
    { label: 'Error', source: this.error },
    { label: 'Library error', source: this.library.error },
    { label: 'Warning', source: this.warning },
  ];

  protected dismissNotice(source: typeof this.error): void {
    source.set('');
    this.editor()?.focus();
  }

  protected readonly viewMode = signal<ViewMode>('split');
  protected readonly isMac = this.api?.isMac ?? false;

  private readonly moveMenuState = effect(() => {
    const enabled = this.session.id() !== undefined;
    if (this.api?.setMoveNoteEnabled) {
      void this.api.setMoveNoteEnabled(enabled).catch(() => {
        this.warning.set('Could not update the File menu.');
      });
    }
  });

  ngAfterViewInit(): void {
    let narrow = window.innerWidth <= 980;
    let restoreSidebar = false;
    const adapt = () => {
      const compact = window.innerWidth <= 980;
      if (compact === narrow) return;
      narrow = compact;
      if (compact) {
        restoreSidebar = this.sidebarOpen();
        this.sidebarOpen.set(false);
      } else if (restoreSidebar) this.sidebarOpen.set(true);
    };
    window.addEventListener('resize', adapt);
    window.addEventListener('keydown', this.handleShortcut, true);
    this.lifetime.onDestroy(() => {
      window.removeEventListener('resize', adapt);
      window.removeEventListener('keydown', this.handleShortcut, true);
    });
    void this.settings.ready.then((loaded) => {
      if (!loaded) this.warning.set('Could not load editor settings.');
    });
    if (this.notes?.getProjects) void this.initializeLibrary();
  }

  private readonly handleShortcut = (event: KeyboardEvent): void => {
    const modifier = this.isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
    if (!modifier || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    if (key === 's') {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) this.requestSave();
      return;
    }
    if (['k', 'n', ','].includes(key) && !event.repeat && !this.busy) {
      event.preventDefault();
      event.stopPropagation();
      if (key === 'k') this.showOpenNote('> ');
      else if (key === 'n') this.requestNewNote();
      else void this.showSettings();
      return;
    }
    if (key === 'o' && this.library.projectId()) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) this.showOpenNote();
      return;
    }
    this.editor()?.handleViewShortcut(event);
  };

  private get busy(): boolean {
    return (
      this.lifetime.destroyed ||
      this.operation !== 'idle' ||
      this.native.checking ||
      this.conflictDialog().open ||
      this.saveDialog().open ||
      this.unsavedDialog().open ||
      this.importDialog().open ||
      this.projectDialog().open ||
      this.openRequested() ||
      (this.openNoteDialog()?.open ?? false) ||
      this.settingsDialog().open ||
      this.projectExplorer().actionOpen
    );
  }

  protected async showSettings(): Promise<void> {
    await this.settings.ready;
    if (!this.busy && !this.settings.saving()) this.settingsDialog().show(this.settings.current());
  }

  protected async toggleTheme(): Promise<void> {
    try {
      await this.settings.toggleTheme();
    } catch {
      this.error.set('Could not save theme. Try again.');
    }
  }

  private async initializeLibrary(): Promise<void> {
    let lastNoteId: string | null = null;
    try {
      lastNoteId = await this.library.initialize();
    } catch {
      this.error.set('Could not open the note library. Please restart the app to retry.');
    }
    if (this.lifetime.destroyed) return;
    this.native.listen(
      () => {
        void this.offerFileRequest();
      },
      () => {
        this.showOpenNote();
      },
      (noteId) => {
        if (this.busy) return;
        const id = noteId ?? this.session.id();
        const note = this.library.explorer().notes.find((entry) => entry.id === id);
        if (note) this.projectExplorer().showMove(note);
      },
    );
    await this.library.refresh();
    if (!this.library.explorer().notes.some(({ id }) => id === lastNoteId)) lastNoteId = null;
    if (lastNoteId && !this.session.dirty() && !this.session.id() && !this.busy) {
      await this.applyEditorAction({ kind: 'open', noteId: lastNoteId });
    } else {
      await this.offerFileRequest();
    }
  }

  protected requestProjectAction(action: ProjectAction): void {
    if (action.kind === 'open-project' && action.projectId === this.library.projectId()) {
      this.explorerOpen.set(true);
      this.cancelProjectDialog();
      return;
    }
    this.requestEditorAction(action);
  }

  protected cancelProjectDialog(): void {
    this.editor()?.focus();
    void this.offerFileRequest();
  }

  protected onExplorerActionClosed(): void {
    if (!this.explorerOpen()) this.editor()?.focus();
    void this.offerFileRequest();
  }

  protected filterByTag(tag: string): void {
    this.setTagFilter(formatTagQuery(tag));
    this.explorerOpen.set(true);
  }

  protected setTagFilter(query: string): void {
    this.section.set('all');
    this.projectExplorer().selectedFolder.set(null);
    this.tagFilter.set(query);
  }

  protected async pickMarkdown(): Promise<void> {
    if (this.busy) return;
    try {
      await this.api?.pickMarkdown();
    } catch {
      this.error.set('Could not open the Markdown picker.');
    }
  }

  protected offerFileRequest(): Promise<void> {
    return this.native.check({
      busy: () => this.busy,
      project: (command) => {
        this.projectDialog().show(command);
      },
      open: () => {
        this.showOpenNote();
      },
      error: (message) => {
        this.error.set(message);
      },
      importFile: async (filename) => {
        const destination = await this.library.importDestination();
        if (!this.lifetime.destroyed)
          this.importDialog().show(filename, this.library.projects(), destination);
      },
    });
  }

  protected confirmImport(projectId: string): void {
    this.requestEditorAction({ kind: 'import', projectId });
  }

  protected async cancelImport(): Promise<void> {
    this.operation = 'switching';
    const discarded = await this.native.discardImport();
    if (!discarded) this.error.set('Could not cancel the Markdown import.');
    this.operation = 'idle';
    this.editor()?.focus();
    if (discarded) await this.offerFileRequest();
  }

  protected requestSave(): void {
    if (this.busy) return;
    this.error.set('');
    if (!this.session.id()) {
      this.saveDialog().show();
      return;
    }
    void this.save();
  }

  protected requestNewNote(): void {
    this.requestEditorAction({ kind: 'new' });
  }

  protected runCommand(command: string): void {
    switch (command) {
      case 'new':
        this.requestNewNote();
        return;
      case 'save':
        this.requestSave();
        return;
      case 'move':
        this.moveCurrent();
        return;
      case 'pin':
        this.toggleFavorite('pins');
        break;
      case 'template':
        this.viewMode.set('split');
        this.editor()?.insertTemplate();
        break;
      case 'favorite':
        this.toggleFavorite();
        break;
      case 'split':
      case 'preview':
      case 'editor':
        this.viewMode.set(command);
        break;
      case 'sidebar':
        this.sidebarOpen.update((open) => !open);
        break;
      case 'explorer':
        this.explorerOpen.update((open) => !open);
        break;
      case 'folder':
        this.createFolder();
        return;
      case 'open':
        this.projectDialog().show('open');
        return;
      case 'project':
        this.projectDialog().show('new');
        return;
      case 'theme':
        void this.toggleTheme();
        break;
      case 'settings':
        void this.showSettings();
        return;
    }
    void this.offerFileRequest();
  }
  protected showOpenNote(initial = ''): void {
    if (!this.library.projectId() || this.native.deferOpen() || this.busy) return;
    this.initialSearch = initial;
    this.openRequested.set(true);
  }

  protected selectQuickOpenNote(noteId: string): void {
    if (noteId === this.session.id()) {
      void this.offerFileRequest();
      return;
    }
    this.requestOpenNote(noteId);
  }

  protected requestOpenNote(noteId: string): void {
    if (noteId !== this.session.id()) this.requestEditorAction({ kind: 'open', noteId });
  }

  private requestEditorAction(action: EditorAction): void {
    if (this.busy) return;
    void this.resolveSwitch('request', action);
  }

  protected async resolveSwitch(event: SwitchEvent, action = this.pendingAction): Promise<void> {
    const decision = decideSwitch(action, this.session.dirty(), event);
    this.pendingAction = undefined;
    switch (decision.kind) {
      case 'prompt':
        this.pendingAction = decision.action;
        this.unsavedDialog().show();
        break;
      case 'apply':
        await this.applyEditorAction(decision.action);
        break;
      case 'cancel-import':
        await this.cancelImport();
        break;
      case 'stay':
        if (event === 'cancel') this.editor()?.focus();
        await this.offerFileRequest();
    }
  }

  private async applyEditorAction(action: EditorAction): Promise<void> {
    const editor = this.editor();
    if (!editor || this.operation !== 'idle') return;
    this.operation = 'switching';
    editor.setEditable(false);
    try {
      let note: Note | null = null;
      const changingProject = action.kind === 'open-project' || action.kind === 'create-project';
      if (changingProject) await this.library.switchProject(action);
      if (action.kind === 'import') {
        note = (await this.api?.finishImport(action.projectId)) ?? null;
        if (!note) throw new Error('Import did not return a note');
      } else if (action.kind === 'open') {
        const projectId = this.library.projectId();
        if (!this.notes || !projectId) throw new Error('Project not found');
        note = await this.notes.openNote(projectId, action.noteId);
      }
      if (this.lifetime.destroyed) return;
      if (action.kind === 'new' && this.viewMode() === 'preview') this.viewMode.set('split');
      editor.load(note?.markdown);
      this.session.load(note ?? undefined);
      this.error.set('');
      if (changingProject) this.explorerOpen.set(true);
      if (action.kind === 'import' && note) await this.library.notesChanged(note.projectId);
    } catch {
      const errors = {
        new: 'Could not create a new note.',
        open: 'Could not open the note.',
        import: 'Could not import the Markdown file.',
        'open-project': 'Could not open the project.',
        'create-project': 'Could not create the project.',
      };
      this.error.set(errors[action.kind]);
      if (!this.lifetime.destroyed) editor.setEditable(true);
    } finally {
      this.operation = 'idle';
      if (!this.lifetime.destroyed) this.editor()?.focus();
    }
    await this.offerFileRequest();
  }

  protected async resolveConflict(choice: 'copy' | 'reload' | 'cancel'): Promise<void> {
    this.conflictDialog().close();
    if (choice === 'copy') {
      await this.save(this.session.title() + ' (copy)', true);
      return;
    }
    const noteId = this.session.id();
    if (choice === 'reload' && noteId) {
      await this.applyEditorAction({ kind: 'open', noteId });
      await this.library.notesChanged();
    }
    await this.resolveSwitch('cancel');
  }

  protected async save(title?: string, copy = false): Promise<void> {
    const editor = this.editor();
    if (!editor || this.operation !== 'idle') return;
    this.operation = 'saving';
    let saved = false;
    try {
      const projectId = this.library.projectId();
      const folder =
        !this.session.id() || copy
          ? this.library.explorer().folders.find((f) => f.id === this.section())
          : undefined;
      await this.session.save(projectId, editor.markdown, title, copy);
      const noteId = this.session.id();
      if (folder && projectId && noteId) {
        try {
          await this.library.moveNote(projectId, noteId, folder.id);
        } catch {
          this.warning.set(
            'Note saved in the project root. Could not move it to the selected folder.',
          );
        }
      }
      saved = true;
      await this.library.notesChanged();
    } catch (error) {
      if (error instanceof Error && error.message.includes('Note revision conflict')) {
        if (!this.lifetime.destroyed) this.conflictDialog().show();
        return;
      }
      this.error.set('Could not save the note. Please try again.');
    } finally {
      this.operation = 'idle';
      if (!this.lifetime.destroyed) this.editor()?.focus();
    }
    if (!this.lifetime.destroyed) await this.resolveSwitch(saved ? 'saved' : 'cancel');
  }
}
