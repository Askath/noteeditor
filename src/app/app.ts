import { Icon } from './features/layout/icon/icon';
import { faBars } from '@fortawesome/free-solid-svg-icons';
import { Editor } from './features/editor/editor';
import { TagPill } from './features/tags/tag-pill';
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  OnDestroy,
  signal,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { Sidebar } from './features/layout/sidebar/sidebar';
import { Footer } from './features/layout/footer/footer';
import { Toolbar } from './features/layout/toolbar/toolbar';
import type { ViewMode } from './features/layout/view-switcher/view-switcher';
import { SaveDialog } from './features/layout/dialog/save-dialog/save-dialog';
import { UnsavedDialog } from './features/layout/dialog/unsaved-dialog/unsaved-dialog';
import { resolveTheme } from './themes/themes';
import { ImportDialog } from './features/layout/dialog/import-dialog/import-dialog';
import { defaultEditorPreferences } from './features/layout/dialog/settings-dialog/editor-preferences';
import { SettingsDialog } from './features/layout/dialog/settings-dialog/settings-dialog';
import { OpenNoteDialog } from './features/layout/dialog/open-note-dialog/open-note-dialog';
import { ProjectDialog } from './features/layout/dialog/project-dialog/project-dialog';
import { ProjectExplorer } from './features/layout/project-explorer/project-explorer';
import type {
  EditorPreferences,
  Explorer,
  Note,
  NoteSummary,
  Project,
  ProjectAction,
  SearchableNote,
} from './notes.types';
import { formatTagQuery, parseTagQuery } from './features/tags/tag-query';

type EditorAction =
  | { kind: 'new' }
  | { kind: 'open'; noteId: string }
  | { kind: 'import'; projectId: string }
  | ProjectAction;

@Component({
  selector: 'app-root',
  imports: [
    Icon,
    Sidebar,
    TagPill,
    Footer,
    Toolbar,
    Editor,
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
export class App implements AfterViewInit, OnDestroy {
  protected readonly faBars = faBars;
  private readonly editor = viewChild(Editor);
  private readonly saveDialog = viewChild.required(SaveDialog);
  private readonly unsavedDialog = viewChild.required(UnsavedDialog);
  private readonly importDialog = viewChild.required(ImportDialog);
  private readonly settingsDialog = viewChild.required(SettingsDialog);
  private readonly openNoteDialog = viewChild.required(OpenNoteDialog);
  private readonly projectDialog = viewChild.required(ProjectDialog);
  private readonly projectExplorer = viewChild.required(ProjectExplorer);
  private readonly api = window.electronAPI;
  private readonly appearanceEffect = effect(() => {
    const theme = resolveTheme(this.editorPreferences().theme);
    document.documentElement.dataset['theme'] = theme.id;
  });
  private loadingEditorPreferences?: Promise<void>;
  protected readonly editorPreferences = signal(defaultEditorPreferences);
  private checkingFileRequest = false;
  private fileRequestChanged = false;
  private openNotePending = false;
  private projectMenuPending = true;
  private unsubscribeImport?: () => void;
  private unsubscribeMoveNote?: () => void;
  private unsubscribeOpenNote?: () => void;
  private unsubscribeProjectMenu?: () => void;
  private destroyed = false;
  private saving = false;
  private editVersion = 0;
  private switching = false;
  private loadingSearchableNotes = false;
  private pendingAction?: EditorAction;
  protected readonly projects = signal<Project[]>([]);
  protected readonly projectId = signal<string | undefined>(undefined);
  private readonly activeNote = signal<NoteSummary | undefined>(undefined);
  protected readonly activeNoteId = computed(() => this.activeNote()?.id);
  protected readonly activeNoteTags = computed(() => this.activeNote()?.tags ?? []);
  protected readonly projectName = computed(
    () => this.projects().find(({ id }) => id === this.projectId())?.name ?? 'Project',
  );
  private explorerLoad = 0;
  protected readonly explorer = linkedSignal({
    source: this.projectId,
    computation: (): Explorer => ({ notes: [], folders: [], sort: 'recent' }),
  });
  protected readonly explorerOpen = signal(false);
  protected readonly tagFilter = linkedSignal({
    source: this.projectId,
    computation: (): string | undefined => undefined,
  });
  protected readonly activeTag = computed(() => {
    const { tags, text } = parseTagQuery(this.tagFilter() ?? '');
    return tags.length === 1 && !text ? tags[0] : undefined;
  });
  protected readonly searchableNotes = linkedSignal({
    source: this.projectId,
    computation: (): SearchableNote[] | undefined => undefined,
  });
  protected readonly sidebarOpen = signal(false);
  protected readonly dirty = signal(false);
  protected readonly error = signal('');
  protected readonly title = signal('Untitled');
  protected readonly viewMode = signal<ViewMode>('split');
  protected readonly isMac = this.api?.isMac ?? false;

  private readonly moveMenuState = effect(() => {
    const enabled = this.activeNoteId() !== undefined;
    if (this.api?.getProjects) {
      void this.api.setMoveNoteEnabled(enabled).catch(() => {
        this.error.set('Could not update the File menu.');
      });
    }
  });

  ngAfterViewInit(): void {
    window.addEventListener('keydown', this.handleShortcut, true);
    if (this.api?.getEditorPreferences) {
      this.loadingEditorPreferences = this.loadEditorPreferences();
    }
    if (this.api?.getProjects) void this.initializeLibrary();
  }

  private readonly handleShortcut = (event: KeyboardEvent): void => {
    const modifier = this.isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
    if (!modifier || event.altKey || event.shiftKey) return;
    const key = event.key.toLowerCase();
    if (key === 'o' && this.unsubscribeOpenNote) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) void this.showOpenNote();
      return;
    }
    this.editor()?.handleViewShortcut(event);
  };

  protected markEdited(): void {
    this.editVersion++;
    this.dirty.set(true);
  }

  private get busy(): boolean {
    return (
      this.destroyed ||
      this.saving ||
      this.switching ||
      this.checkingFileRequest ||
      this.saveDialog().open ||
      this.unsavedDialog().open ||
      this.importDialog().open ||
      this.projectDialog().open ||
      this.openNoteDialog().open ||
      this.loadingSearchableNotes ||
      this.settingsDialog().open ||
      this.projectExplorer().actionOpen
    );
  }

  private async loadEditorPreferences(): Promise<void> {
    try {
      const preferences = await this.api?.getEditorPreferences();
      if (preferences && !this.destroyed) this.editorPreferences.set(preferences);
    } catch {
      if (!this.destroyed) this.error.set('Could not load editor settings.');
    }
  }

  protected async showSettings(): Promise<void> {
    await this.loadingEditorPreferences;
    if (this.sidebarOpen() && !this.busy) this.settingsDialog().show(this.editorPreferences());
  }

  protected readonly savingTheme = signal(false);
  protected readonly darkTheme = computed(() => resolveTheme(this.editorPreferences().theme).dark);

  protected async toggleTheme(): Promise<void> {
    await this.loadingEditorPreferences;
    if (this.savingTheme()) return;
    const preferences = { ...this.editorPreferences(), theme: this.darkTheme() ? 'light' : 'dark' };
    this.savingTheme.set(true);
    try {
      await this.api?.saveEditorPreferences(preferences);
      this.editorPreferences.set(preferences);
    } catch {
      this.error.set('Could not save theme. Try again.');
    } finally {
      this.savingTheme.set(false);
    }
  }

  protected applyEditorPreferences(preferences: EditorPreferences): void {
    this.editorPreferences.set(preferences);
    this.closeSettings();
  }

  protected closeSettings(): void {
    void this.offerFileRequest();
  }

  private async initializeLibrary(): Promise<void> {
    if (!this.api) return;
    let lastNoteId: string | null = null;
    try {
      const { projects, lastProjectId, lastNoteId: savedNoteId } = await this.api.getProjects();
      if (this.destroyed) return;
      this.projects.set(projects);
      this.projectId.set(lastProjectId);
      lastNoteId = savedNoteId;
    } catch {
      this.error.set('Could not open the note library. Please restart the app to retry.');
    }
    if (this.destroyed) return;
    this.unsubscribeProjectMenu = this.api.onProjectMenuAvailable(() => {
      this.projectMenuPending = true;
      this.fileRequestChanged = true;
      void this.offerFileRequest();
    });
    this.unsubscribeImport = this.api.onImportAvailable(() => {
      this.fileRequestChanged = true;
      void this.offerFileRequest();
    });
    this.unsubscribeOpenNote = this.api.onOpenNoteRequested(() => {
      void this.showOpenNote();
    });
    this.unsubscribeMoveNote = this.api.onMoveNoteRequested((noteId) => {
      if (this.busy) return;
      const id = noteId ?? this.activeNoteId();
      const note = this.explorer().notes.find((entry) => entry.id === id);
      if (note) this.projectExplorer().showMove(note);
    });
    await this.refreshExplorer();
    if (!this.explorer().notes.some(({ id }) => id === lastNoteId)) lastNoteId = null;
    if (lastNoteId && !this.dirty() && !this.activeNoteId() && !this.busy) {
      await this.applyEditorAction({ kind: 'open', noteId: lastNoteId });
    } else {
      await this.offerFileRequest();
    }
  }

  protected requestProjectAction(action: ProjectAction): void {
    if (action.kind === 'open-project' && action.projectId === this.projectId()) {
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

  protected async refreshExplorer(): Promise<void> {
    const projectId = this.projectId();
    if (!this.api || !projectId) return;
    const load = ++this.explorerLoad;
    try {
      const explorer = await this.api.getExplorer(projectId);
      if (load === this.explorerLoad && projectId === this.projectId()) this.explorer.set(explorer);
    } catch {
      if (load === this.explorerLoad && projectId === this.projectId()) {
        this.error.set('Could not load notes for this project.');
      }
    }
  }

  protected filterByTag(tag: string): void {
    this.tagFilter.set(formatTagQuery(tag));
    this.explorerOpen.set(true);
  }

  protected updateTagFilter(query: string): void {
    this.tagFilter.set(query);
  }

  private async offerFileRequest(): Promise<void> {
    if (!this.api || this.busy) return;
    let filename: string | null = null;
    this.checkingFileRequest = true;
    this.fileRequestChanged = false;
    try {
      if (this.projectMenuPending) {
        this.projectMenuPending = false;
        const command = await this.api.takeProjectMenu().catch(() => {
          this.error.set('Could not open the project menu.');
          return null;
        });
        if (this.destroyed) return;
        if (command) {
          this.projectDialog().show(command);
          return;
        }
      }
      filename = await this.api.peekImport();
      if (!filename) return;
      const { projects, lastProjectId } = await this.api.getProjects();
      if (this.destroyed) return;
      this.projects.set(projects);
      const projectId = this.projectId();
      const destination =
        projectId && projects.some(({ id }) => id === projectId) ? projectId : lastProjectId;
      this.importDialog().show(filename, projects, destination);
    } catch {
      this.error.set('Could not prepare the Markdown import.');
      if (filename && (await this.discardImport())) this.fileRequestChanged = true;
    } finally {
      this.checkingFileRequest = false;
      if (this.fileRequestChanged) void this.offerFileRequest();
      else if (this.openNotePending) {
        this.openNotePending = false;
        void this.showOpenNote();
      }
    }
  }

  private async discardImport(): Promise<boolean> {
    try {
      await this.api?.finishImport();
      return true;
    } catch {
      this.error.set('Could not cancel the Markdown import.');
      return false;
    }
  }

  protected confirmImport(projectId: string): void {
    this.requestEditorAction({ kind: 'import', projectId });
  }

  protected async cancelImport(): Promise<void> {
    this.switching = true;
    const discarded = await this.discardImport();
    this.switching = false;
    this.editor()?.focus();
    if (discarded) await this.offerFileRequest();
  }

  protected requestSave(): void {
    if (this.busy) return;
    this.error.set('');
    if (!this.activeNote()) {
      this.saveDialog().show();
      return;
    }
    void this.save();
  }

  protected submitSave(title: string): void {
    void this.save(title);
  }

  protected cancelSave(): void {
    void this.cancelEditorAction();
  }

  protected requestNewNote(): void {
    this.requestEditorAction({ kind: 'new' });
  }

  private async showOpenNote(): Promise<void> {
    const projectId = this.projectId();
    if (!projectId) return;
    if (this.checkingFileRequest) {
      this.openNotePending = true;
      return;
    }
    if (this.busy) return;
    this.loadingSearchableNotes = true;
    try {
      if (!this.searchableNotes() && this.api) {
        this.searchableNotes.set(await this.api.getSearchableNotes(projectId));
      }
      if (projectId === this.projectId()) this.openNoteDialog().show();
    } catch {
      this.error.set('Could not search note content.');
    } finally {
      this.loadingSearchableNotes = false;
    }
  }

  protected selectQuickOpenNote(noteId: string): void {
    if (noteId === this.activeNoteId()) {
      this.closeQuickOpen();
      return;
    }
    this.requestOpenNote(noteId);
  }

  protected closeQuickOpen(): void {
    void this.offerFileRequest();
  }

  protected requestOpenNote(noteId: string): void {
    if (noteId !== this.activeNoteId()) this.requestEditorAction({ kind: 'open', noteId });
  }

  private requestEditorAction(action: EditorAction): void {
    if (this.busy) return;
    if (this.dirty()) {
      this.pendingAction = action;
      this.unsavedDialog().show();
    } else {
      void this.applyEditorAction(action);
    }
  }

  protected saveBeforeSwitch(): void {
    this.requestSave();
  }

  protected discardAndSwitch(): void {
    const action = this.pendingAction;
    this.pendingAction = undefined;
    if (action) void this.applyEditorAction(action);
  }

  protected async cancelEditorAction(): Promise<void> {
    const action = this.pendingAction;
    this.pendingAction = undefined;
    if (action?.kind === 'import') {
      await this.cancelImport();
    } else {
      this.editor()?.focus();
      await this.offerFileRequest();
    }
  }

  private async applyEditorAction(action: EditorAction): Promise<void> {
    const editor = this.editor();
    if (!editor || this.switching) return;
    this.switching = true;
    editor.setEditable(false);
    try {
      let note: Note | null = null;
      let openedProjectId: string | undefined;
      let openedExplorer: Explorer | undefined;
      if (action.kind === 'open-project' || action.kind === 'create-project') {
        if (!this.api) throw new Error('Project library unavailable');
        if (action.kind === 'open-project') {
          openedExplorer = await this.api.openProject(action.projectId);
          openedProjectId = action.projectId;
        } else {
          const project = await this.api.createProject(action.name);
          openedProjectId = project.id;
          this.projects.update((projects) =>
            [...projects, project].sort((a, b) => a.name.localeCompare(b.name)),
          );
        }
      }
      if (action.kind === 'import') {
        note = (await this.api?.finishImport(action.projectId)) ?? null;
        if (!note) throw new Error('Import did not return a note');
      } else if (action.kind === 'open') {
        const projectId = this.projectId();
        if (!this.api || !projectId) throw new Error('Project not found');
        note = await this.api.openNote(projectId, action.noteId);
      }
      if (this.destroyed) return;
      editor.load(note?.markdown);
      this.activeNote.set(note ?? undefined);
      this.editVersion = 0;
      this.dirty.set(false);
      this.title.set(note?.title ?? 'Untitled');
      this.error.set('');
      if (openedProjectId) {
        this.explorerLoad++;
        this.projectId.set(openedProjectId);
        if (openedExplorer) this.explorer.set(openedExplorer);
        this.explorerOpen.set(true);
      } else if (action.kind === 'import' && note) {
        this.searchableNotes.set(undefined);
        this.projectId.set(note.projectId);
        await this.refreshExplorer();
      }
    } catch {
      const errors = {
        new: 'Could not create a new note.',
        open: 'Could not open the note.',
        import: 'Could not import the Markdown file.',
        'open-project': 'Could not open the project.',
        'create-project': 'Could not create the project.',
      };
      this.error.set(errors[action.kind]);
      if (!this.destroyed) editor.setEditable(true);
    } finally {
      this.switching = false;
      if (!this.destroyed) this.editor()?.focus();
    }
    await this.offerFileRequest();
  }

  private async save(title?: string): Promise<void> {
    const editor = this.editor();
    if (!editor || this.saving) return;
    this.saving = true;
    const editVersion = this.editVersion;
    const markdown = editor.markdown;
    const projectId = this.projectId();
    const note = this.activeNote();
    let saved = false;
    try {
      if (!this.api || !projectId) throw new Error('Project not found');
      const result = await this.api.saveNote(
        note
          ? {
              projectId: note.projectId,
              markdown,
              noteId: note.id,
              expectedRevision: note.revision,
            }
          : { projectId, markdown, title: title ?? '' },
      );
      if (note?.updatedAt !== result.updatedAt) this.searchableNotes.set(undefined);
      this.activeNote.set(result);
      this.title.set(result.title);
      this.dirty.set(this.editVersion !== editVersion);
      saved = true;
      await this.refreshExplorer();
    } catch (error) {
      this.error.set(
        error instanceof Error && error.message.includes('Note revision conflict')
          ? 'Could not save. This note changed since you opened it.'
          : 'Could not save the note. Please try again.',
      );
    } finally {
      this.saving = false;
      if (!this.destroyed) this.editor()?.focus();
    }
    const action = this.pendingAction;
    this.pendingAction = undefined;
    if (action && saved && !this.dirty()) {
      await this.applyEditorAction(action);
    } else if (action?.kind === 'import') {
      await this.cancelImport();
    } else {
      await this.offerFileRequest();
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true;
    this.unsubscribeImport?.();
    this.unsubscribeMoveNote?.();
    this.unsubscribeProjectMenu?.();
    this.unsubscribeOpenNote?.();
    window.removeEventListener('keydown', this.handleShortcut, true);
  }
}
