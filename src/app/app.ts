import { Icon } from './features/layout/icon/icon';
import { faBars } from '@fortawesome/free-solid-svg-icons';
import { slashCommands } from './features/editor/slash-commands';
import { TagPill } from './features/tags/tag-pill';
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  OnDestroy,
  signal,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { markdown } from '@codemirror/lang-markdown';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView } from '@codemirror/view';
import { keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { Sidebar } from './features/layout/sidebar/sidebar';
import { Footer } from './features/layout/footer/footer';
import { Toolbar } from './features/layout/toolbar/toolbar';
import type { ViewMode } from './features/layout/view-switcher/view-switcher';
import { Preview } from './features/preview/preview';
import { SaveDialog } from './features/layout/dialog/save-dialog/save-dialog';
import { UnsavedDialog } from './features/layout/dialog/unsaved-dialog/unsaved-dialog';
import { resolveTheme } from './themes/themes';
import { mapScrollPosition, type ScrollAnchor } from './features/preview/scroll-sync';

import { ImportDialog } from './features/layout/dialog/import-dialog/import-dialog';
import {
  defaultEditorPreferences,
  editorFonts,
} from './features/layout/dialog/settings-dialog/editor-preferences';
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
    Preview,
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
  private readonly editorHost = viewChild.required<ElementRef<HTMLElement>>('editorHost');
  private readonly previewHost = viewChild<Preview, ElementRef<HTMLElement>>('previewHost', {
    read: ElementRef,
  });
  private readonly saveDialog = viewChild.required(SaveDialog);
  private readonly unsavedDialog = viewChild.required(UnsavedDialog);
  private readonly importDialog = viewChild.required(ImportDialog);
  private readonly settingsDialog = viewChild.required(SettingsDialog);
  private readonly openNoteDialog = viewChild.required(OpenNoteDialog);
  private readonly projectDialog = viewChild.required(ProjectDialog);
  private readonly projectExplorer = viewChild.required(ProjectExplorer);
  private readonly api = window.electronAPI;
  private readonly themeCompartment = new Compartment();
  private readonly appearanceEffect = effect(() => {
    const theme = resolveTheme(this.editorPreferences().theme);
    document.documentElement.dataset['theme'] = theme.id;
    this.editor?.dispatch({ effects: this.themeCompartment.reconfigure(theme.editor) });
  });
  private readonly editable = new Compartment();
  private loadingEditorPreferences?: Promise<void>;
  protected readonly editorPreferences = signal(defaultEditorPreferences);
  protected readonly editorFontFamily = computed(
    () => editorFonts.find(({ id }) => id === this.editorPreferences().fontFamily)?.family,
  );
  private editor?: EditorView;
  private previewTimer?: ReturnType<typeof setTimeout>;
  private scrollFrame?: number;
  private resizeObserver?: ResizeObserver;
  private previewMutationObserver?: MutationObserver;
  private readonly pendingScroll = new WeakMap<HTMLElement, number>();
  private lastScrollSource: 'editor' | 'preview' = 'editor';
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
  protected readonly previewMarkdown = signal('');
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

  private readonly previewScrollEffect = effect((onCleanup) => {
    const preview = this.previewHost()?.nativeElement;
    if (!preview) return;
    preview.addEventListener('scroll', this.onPreviewScroll, { passive: true });
    this.resizeObserver?.observe(preview);
    this.previewMutationObserver = new MutationObserver(() => {
      if (this.viewMode() === 'split') this.scheduleScrollSync(this.lastScrollSource);
    });
    this.previewMutationObserver.observe(preview, { childList: true, subtree: true });
    onCleanup(() => {
      preview.removeEventListener('scroll', this.onPreviewScroll);
      this.resizeObserver?.unobserve(preview);
      this.previewMutationObserver?.disconnect();
      this.previewMutationObserver = undefined;
    });
  });

  private readonly syncViewMode = effect(() => {
    const mode = this.viewMode();
    if (mode === 'split') this.scheduleScrollSync(this.lastScrollSource);
    else this.lastScrollSource = mode;
  });

  ngAfterViewInit(): void {
    window.addEventListener('keydown', this.handleShortcut, true);
    this.editor = new EditorView({
      parent: this.editorHost().nativeElement,
      state: this.createEditorState(),
    });
    this.editor.scrollDOM.tabIndex = 0;
    this.editor.scrollDOM.setAttribute('role', 'region');
    this.editor.scrollDOM.setAttribute('aria-label', 'Editor scroll area');
    this.editor.scrollDOM.addEventListener('scroll', this.onEditorScroll, { passive: true });
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.scheduleScrollSync(this.lastScrollSource);
      });
      this.resizeObserver.observe(this.editor.scrollDOM);
      const preview = this.previewHost()?.nativeElement;
      if (preview) this.resizeObserver.observe(preview);
    }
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
    if (key !== 'e' && key !== 'p') return;
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const inEditor = this.editorHost().nativeElement.contains(target);
    const inPreview =
      this.viewMode() === 'preview' &&
      this.previewHost()?.nativeElement.contains(target) &&
      !target.closest('a, button, input, select, textarea, [contenteditable="true"]');
    if (!inEditor && !inPreview) return;

    event.preventDefault();
    event.stopPropagation();
    const mode: ViewMode =
      key === 'p' ? 'split' : this.viewMode() === 'editor' ? 'preview' : 'editor';
    this.viewMode.set(mode);
    setTimeout(() => {
      if (this.viewMode() !== mode) return;
      if (mode === 'preview') this.previewHost()?.nativeElement.focus();
      else this.editor?.focus();
    });
  };

  private readonly onEditorScroll = (): void => {
    this.handlePaneScroll('editor');
  };
  private readonly onPreviewScroll = (): void => {
    this.handlePaneScroll('preview');
  };

  private handlePaneScroll(source: 'editor' | 'preview'): void {
    const sourcePane =
      source === 'editor' ? this.editor?.scrollDOM : this.previewHost()?.nativeElement;
    if (!sourcePane?.clientHeight) return;
    const expected = this.pendingScroll.get(sourcePane);
    if (expected !== undefined) {
      this.pendingScroll.delete(sourcePane);
      if (Math.abs(sourcePane.scrollTop - expected) < 1) return;
    }
    this.lastScrollSource = source;
    if (this.viewMode() === 'split') this.scheduleScrollSync(source);
  }

  private scheduleScrollSync(source: 'editor' | 'preview'): void {
    this.lastScrollSource = source;
    if (this.scrollFrame !== undefined || this.viewMode() !== 'split') return;
    this.scrollFrame = requestAnimationFrame(() => {
      this.scrollFrame = undefined;
      if (this.viewMode() === 'split') this.syncScroll(this.lastScrollSource);
    });
  }

  private syncScroll(source: 'editor' | 'preview'): void {
    const editor = this.editor;
    const preview = this.previewHost()?.nativeElement;
    if (!editor || !preview || !editor.scrollDOM.clientHeight || !preview.clientHeight) return;

    const sourcePane = source === 'editor' ? editor.scrollDOM : preview;
    const targetPane = source === 'editor' ? preview : editor.scrollDOM;
    const sourceMax = sourcePane.scrollHeight - sourcePane.clientHeight;
    const targetMax = targetPane.scrollHeight - targetPane.clientHeight;
    if (sourceMax <= 0 || targetMax <= 0) return;
    const anchors = this.getScrollAnchors(editor, preview, source);
    const targetTop = Math.max(
      0,
      Math.min(targetMax, mapScrollPosition(anchors, sourcePane.scrollTop, sourceMax, targetMax)),
    );
    if (Math.abs(targetPane.scrollTop - targetTop) < 1) return;
    targetPane.scrollTop = targetTop;
    this.pendingScroll.set(targetPane, targetPane.scrollTop);
  }

  private getScrollAnchors(
    editor: EditorView,
    preview: HTMLElement,
    source: 'editor' | 'preview',
  ): ScrollAnchor[] {
    const editorMax = editor.scrollDOM.scrollHeight - editor.scrollDOM.clientHeight;
    const previewMax = preview.scrollHeight - preview.clientHeight;
    const anchors: ScrollAnchor[] = [{ source: 0, target: 0 }];
    const previewTop = preview.getBoundingClientRect().top;
    const editorOffset =
      editor.documentTop +
      editor.scrollDOM.scrollTop -
      editor.scrollDOM.getBoundingClientRect().top;
    for (const block of preview.querySelectorAll<HTMLElement>('[data-source-line]')) {
      const lineNumber = Number(block.dataset['sourceLine']);
      if (!Number.isInteger(lineNumber) || lineNumber < 1 || lineNumber > editor.state.doc.lines)
        continue;
      const line = editor.state.doc.line(lineNumber);
      const editorTop = editor.lineBlockAt(line.from).top + editorOffset;
      const blockTop = block.getBoundingClientRect().top - previewTop + preview.scrollTop;
      if (editorTop >= editorMax || blockTop >= previewMax) continue;
      anchors.push(
        source === 'editor'
          ? { source: editorTop, target: blockTop }
          : { source: blockTop, target: editorTop },
      );
    }
    anchors.push(
      source === 'editor'
        ? { source: editorMax, target: previewMax }
        : { source: previewMax, target: editorMax },
    );
    anchors.sort((left, right) => left.source - right.source);
    return anchors.filter(
      (anchor, index) => index === 0 || anchor.source > anchors[index - 1].source,
    );
  }

  private createEditorState(markdownText = ''): EditorState {
    return EditorState.create({
      doc: markdownText,
      extensions: [
        basicSetup,
        markdown(),
        slashCommands,
        this.themeCompartment.of(resolveTheme(this.editorPreferences().theme).editor),
        this.editable.of(EditorView.editable.of(true)),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Markdown editor' }),
        keymap.of([
          {
            key: 'Mod-s',
            run: () => {
              this.requestSave();
              return true;
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            this.editVersion++;
            this.dirty.set(true);
            this.previewTimer ??= setTimeout(() => {
              this.previewTimer = undefined;
              this.previewMarkdown.set(this.editor?.state.doc.toString() ?? '');
            }, 200);
          }
        }),
      ],
    });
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
    this.editor?.focus();
    void this.offerFileRequest();
  }

  protected onExplorerActionClosed(): void {
    if (!this.explorerOpen()) this.editor?.focus();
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
    this.editor?.focus();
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
      this.editor?.focus();
      await this.offerFileRequest();
    }
  }

  private async applyEditorAction(action: EditorAction): Promise<void> {
    if (!this.editor || this.switching) return;
    this.switching = true;
    this.editor.dispatch({ effects: this.editable.reconfigure(EditorView.editable.of(false)) });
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
      this.editor.setState(this.createEditorState(note?.markdown));
      clearTimeout(this.previewTimer);
      this.previewTimer = undefined;
      this.previewMarkdown.set(note?.markdown ?? '');
      this.editor.scrollDOM.scrollTop = 0;
      const preview = this.previewHost()?.nativeElement;
      if (preview) preview.scrollTop = 0;
      this.lastScrollSource = 'editor';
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
      this.editor.dispatch({ effects: this.editable.reconfigure(EditorView.editable.of(true)) });
    } finally {
      this.switching = false;
      this.editor.focus();
    }
    await this.offerFileRequest();
  }

  private async save(title?: string): Promise<void> {
    if (!this.editor || this.saving) return;
    this.saving = true;
    const editVersion = this.editVersion;
    const markdown = this.editor.state.doc.toString();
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
      this.editor.focus();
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
    clearTimeout(this.previewTimer);
    if (this.scrollFrame !== undefined) cancelAnimationFrame(this.scrollFrame);
    this.editor?.scrollDOM.removeEventListener('scroll', this.onEditorScroll);
    this.resizeObserver?.disconnect();
    this.previewMutationObserver?.disconnect();
    this.editor?.destroy();
  }
}
