import {
  AfterViewInit,
  Component,
  effect,
  ElementRef,
  OnDestroy,
  signal,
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
import { materialLight } from '@fsegurai/codemirror-theme-bundle';
import { mapScrollPosition, type ScrollAnchor } from './features/preview/scroll-sync';

declare global {
  interface Window {
    electronAPI: {
      readonly isMac: boolean;
      newNote: () => Promise<void>;
      saveNote: (content: string, title?: string) => Promise<boolean>;
    };
  }
}

@Component({
  selector: 'app-root',
  imports: [Sidebar, Footer, Toolbar, Preview, SaveDialog, UnsavedDialog],
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App implements AfterViewInit, OnDestroy {
  private readonly editorHost = viewChild.required<ElementRef<HTMLElement>>('editorHost');
  private readonly previewHost = viewChild<Preview, ElementRef<HTMLElement>>('previewHost', {
    read: ElementRef,
  });
  private readonly saveDialog = viewChild.required(SaveDialog);
  private readonly unsavedDialog = viewChild.required(UnsavedDialog);
  private readonly editable = new Compartment();
  private editor?: EditorView;
  private previewTimer?: ReturnType<typeof setTimeout>;
  private scrollFrame?: number;
  private resizeObserver?: ResizeObserver;
  private previewMutationObserver?: MutationObserver;
  private readonly pendingScroll = new WeakMap<HTMLElement, number>();
  private lastScrollSource: 'editor' | 'preview' = 'editor';
  private saved = false;
  private saving = false;
  private revision = 0;
  private switching = false;
  private newAfterSave = false;
  protected readonly sidebarOpen = signal(false);
  protected readonly dirty = signal(false);
  protected readonly error = signal('');
  protected readonly title = signal('Untitled');
  protected readonly previewMarkdown = signal('');
  protected readonly viewMode = signal<ViewMode>('split');
  protected readonly isMac =
    (Reflect.get(window, 'electronAPI') as { isMac: boolean } | undefined)?.isMac ?? false;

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
    window.addEventListener('keydown', this.handleViewShortcut, true);
    EditorView.theme({
      '&': {
        fontSize: '18px',
      },
      '.cm-content, .cm-gutters': {
        fontFamily: "'JetBrains Mono', Menlo, Monaco, monospace",
      },
    });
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
  }

  private readonly handleViewShortcut = (event: KeyboardEvent): void => {
    const modifier = this.isMac ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
    if (
      !modifier ||
      event.altKey ||
      event.shiftKey ||
      !['e', 'p'].includes(event.key.toLowerCase())
    )
      return;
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
      event.key.toLowerCase() === 'p'
        ? 'split'
        : this.viewMode() === 'editor'
          ? 'preview'
          : 'editor';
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

  private createEditorState(): EditorState {
    return EditorState.create({
      extensions: [
        basicSetup,
        markdown(),
        materialLight,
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
            this.revision++;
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

  protected requestSave(): void {
    if (this.saving || this.switching || this.saveDialog().open || this.unsavedDialog().open)
      return;
    this.error.set('');
    if (!this.saved) {
      this.saveDialog().show();
      return;
    }
    void this.save();
  }

  protected submitSave(title: string): void {
    void this.save(title);
  }

  protected cancelSave(): void {
    this.newAfterSave = false;
    this.editor?.focus();
  }

  protected requestNewNote(): void {
    if (this.saving || this.switching || this.saveDialog().open || this.unsavedDialog().open)
      return;
    if (this.dirty()) {
      this.unsavedDialog().show();
    } else {
      void this.openNewNote();
    }
  }

  protected saveBeforeNew(): void {
    this.newAfterSave = true;
    this.requestSave();
  }

  protected discardAndNew(): void {
    void this.openNewNote();
  }

  protected cancelNewNote(): void {
    this.editor?.focus();
  }

  private async openNewNote(): Promise<void> {
    if (!this.editor || this.switching) return;
    this.switching = true;
    this.editor.dispatch({ effects: this.editable.reconfigure(EditorView.editable.of(false)) });
    try {
      await window.electronAPI.newNote();
      this.editor.setState(this.createEditorState());
      clearTimeout(this.previewTimer);
      this.previewTimer = undefined;
      this.previewMarkdown.set('');
      this.editor.scrollDOM.scrollTop = 0;
      const preview = this.previewHost()?.nativeElement;
      if (preview) preview.scrollTop = 0;
      this.lastScrollSource = 'editor';
      this.saved = false;
      this.revision = 0;
      this.dirty.set(false);
      this.title.set('Untitled');
      this.error.set('');
    } catch {
      this.error.set('Could not create a new note. Please try again.');
      this.editor.dispatch({ effects: this.editable.reconfigure(EditorView.editable.of(true)) });
    } finally {
      this.switching = false;
      this.editor.focus();
    }
  }

  private async save(title?: string): Promise<void> {
    if (!this.editor || this.saving) return;
    this.saving = true;
    const revision = this.revision;
    const content = this.editor.state.doc.toString();
    try {
      if (await window.electronAPI.saveNote(content, title)) {
        this.saved = true;
        if (title) this.title.set(title);
        this.dirty.set(this.revision !== revision);
      } else {
        this.error.set('Could not save the note. Please try again.');
      }
    } catch {
      this.error.set('Could not save the note. Please try again.');
    } finally {
      this.saving = false;
      this.editor.focus();
    }
    const openNew = this.newAfterSave && !this.dirty() && !this.error();
    this.newAfterSave = false;
    if (openNew) await this.openNewNote();
  }

  ngOnDestroy(): void {
    window.removeEventListener('keydown', this.handleViewShortcut, true);
    clearTimeout(this.previewTimer);
    if (this.scrollFrame !== undefined) cancelAnimationFrame(this.scrollFrame);
    this.editor?.scrollDOM.removeEventListener('scroll', this.onEditorScroll);
    this.resizeObserver?.disconnect();
    this.previewMutationObserver?.disconnect();
    this.editor?.destroy();
  }
}
