import { selectionTools } from './selection-tools';
import {
  AfterViewInit,
  Component,
  computed,
  effect,
  ElementRef,
  inject,
  input,
  model,
  OnDestroy,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { markdown } from '@codemirror/lang-markdown';
import { Compartment, EditorState } from '@codemirror/state';
import { EditorView, keymap } from '@codemirror/view';
import { basicSetup } from 'codemirror';
import { slashCommands } from './slash-commands';
import type { ViewMode } from '../layout/view-switcher/view-switcher';
import { Preview } from '../preview/preview';
import { resolveTheme } from '../../themes/themes';
import { mapScrollPosition, type ScrollAnchor } from '../preview/scroll-sync';
import { defaultEditorPreferences, fontName } from './editor-preferences';

@Component({
  selector: 'app-editor',
  imports: [Preview],
  templateUrl: './editor.html',
  styleUrl: './editor.css',
  host: { class: 'flex min-h-0 min-w-0 flex-1' },
})
export class Editor implements AfterViewInit, OnDestroy {
  readonly preferences = input(defaultEditorPreferences);
  readonly viewMode = model<ViewMode>('split');
  readonly edited = output();
  readonly saveRequested = output();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly preferredWidth = signal(50);
  protected readonly minimum = signal(25);
  protected readonly editorWidth = computed(() => this.clampWidth(this.preferredWidth()));

  private clampWidth(width: number): number {
    return Math.max(this.minimum(), Math.min(100 - this.minimum(), width));
  }

  protected startResize(event: PointerEvent, divider: HTMLElement): void {
    if (event.button !== 0 || !event.isPrimary) return;
    divider.setPointerCapture(event.pointerId);
  }

  protected resize(event: PointerEvent, divider: HTMLElement): void {
    if (!divider.hasPointerCapture(event.pointerId)) return;
    const { left, width } = this.host.nativeElement.getBoundingClientRect();
    const available = width - divider.offsetWidth;
    if (available <= 0) return;
    const percent = (100 * (event.clientX - left - divider.offsetWidth / 2)) / available;
    this.preferredWidth.set(this.clampWidth(Math.round(percent)));
  }

  protected resizeByKey(event: KeyboardEvent): void {
    const current = this.editorWidth();
    const widths: Record<string, number> = {
      ArrowLeft: current - 5,
      ArrowRight: current + 5,
      Home: 0,
      End: 100,
    };
    if (!Object.hasOwn(widths, event.key)) return;
    event.preventDefault();
    this.preferredWidth.set(this.clampWidth(widths[event.key]));
  }

  private readonly editorHost = viewChild.required<ElementRef<HTMLElement>>('editorHost');
  private readonly previewHost = viewChild<Preview, ElementRef<HTMLElement>>('previewHost', {
    read: ElementRef,
  });
  private readonly themeCompartment = new Compartment();
  private readonly appearanceEffect = effect(() => {
    const theme = resolveTheme(this.preferences().theme);
    this.editor?.dispatch({ effects: this.themeCompartment.reconfigure(theme.editor) });
  });
  private readonly editable = new Compartment();
  protected readonly editorFontFamily = computed(() => {
    const family = fontName(this.preferences().fontFamily);
    return family ? JSON.stringify(family) + ', monospace' : 'JetBrains Mono, monospace';
  });
  private editor?: EditorView;
  private previewTimer?: ReturnType<typeof setTimeout>;
  private scrollFrame?: number;
  private resizeObserver?: ResizeObserver;
  private previewMutationObserver?: MutationObserver;
  private readonly pendingScroll = new WeakMap<HTMLElement, number>();
  private lastScrollSource: 'editor' | 'preview' = 'editor';
  protected readonly previewMarkdown = signal('');
  readonly words = computed(() => this.previewMarkdown().match(/\S+/g)?.length ?? 0);
  readonly position = signal('Ln 1, Col 1');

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
        // Reserve 160px per pane when possible, sharing narrower space equally.
        const available = Math.max(1, this.host.nativeElement.clientWidth - 8);
        this.minimum.set(Math.min(50, Math.max(25, Math.ceil(16000 / available))));
        this.scheduleScrollSync(this.lastScrollSource);
      });
      this.resizeObserver.observe(this.host.nativeElement);
      this.resizeObserver.observe(this.editor.scrollDOM);
      const preview = this.previewHost()?.nativeElement;
      if (preview) this.resizeObserver.observe(preview);
    }
  }

  insertTemplate(): void {
    const view = this.editor;
    if (!view?.state.facet(EditorView.editable)) return;
    const insert =
      (view.state.doc.length ? '\n\n' : '') +
      '## Meeting notes\n\n### Discussion\n\n- \n\n### Next steps\n\n- [ ] ';
    view.dispatch({
      ...view.state.replaceSelection(insert),
      scrollIntoView: true,
      userEvent: 'input.template',
    });
    view.focus();
  }
  get markdown(): string {
    return this.editor?.state.doc.toString() ?? '';
  }

  focus(): void {
    this.editor?.focus();
  }

  setEditable(enabled: boolean): void {
    this.editor?.dispatch({ effects: this.editable.reconfigure(EditorView.editable.of(enabled)) });
  }

  load(markdownText = ''): void {
    if (!this.editor) return;
    this.editor.setState(this.createEditorState(markdownText));
    clearTimeout(this.previewTimer);
    this.previewTimer = undefined;
    this.position.set('Ln 1, Col 1');
    this.previewMarkdown.set(markdownText);
    this.editor.scrollDOM.scrollTop = 0;
    const preview = this.previewHost()?.nativeElement;
    if (preview) preview.scrollTop = 0;
    this.lastScrollSource = 'editor';
  }

  handleViewShortcut(event: KeyboardEvent): void {
    const key = event.key.toLowerCase();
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
  }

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
        // Escape must dismiss formatting before CodeMirror collapses the selection.
        selectionTools,
        basicSetup,
        markdown(),
        slashCommands,
        this.themeCompartment.of(resolveTheme(this.preferences().theme).editor),
        this.editable.of(EditorView.editable.of(true)),
        EditorView.lineWrapping,
        EditorView.contentAttributes.of({ 'aria-label': 'Markdown editor' }),
        keymap.of([
          {
            key: 'Mod-s',
            run: () => {
              this.saveRequested.emit();
              return true;
            },
          },
        ]),
        EditorView.updateListener.of((update) => {
          if (update.selectionSet || update.docChanged) {
            const pos = update.state.selection.main.head;
            const line = update.state.doc.lineAt(pos);
            this.position.set(
              'Ln ' + line.number.toString() + ', Col ' + (pos - line.from + 1).toString(),
            );
          }
          if (update.docChanged) {
            this.edited.emit();
            this.previewTimer ??= setTimeout(() => {
              this.previewTimer = undefined;
              this.previewMarkdown.set(this.markdown);
            }, 200);
          }
        }),
      ],
    });
  }

  ngOnDestroy(): void {
    clearTimeout(this.previewTimer);
    if (this.scrollFrame !== undefined) cancelAnimationFrame(this.scrollFrame);
    this.editor?.scrollDOM.removeEventListener('scroll', this.onEditorScroll);
    this.resizeObserver?.disconnect();
    this.previewMutationObserver?.disconnect();
    this.editor?.destroy();
  }
}
