import { TestBed } from '@angular/core/testing';
import { EditorView } from '@codemirror/view';
import type { WritableSignal } from '@angular/core';
import type { Explorer } from './notes.types';
import { App } from './app';

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([true, false])('shows a custom title bar only on macOS: %s', (isMac) => {
    vi.stubGlobal('electronAPI', { isMac });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(!!host.querySelector('.titlebar')).toBe(isMac);
    fixture.destroy();
  });

  it('shows the sidebar empty state when the library is unavailable', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const toggle = host.querySelector<HTMLButtonElement>('[aria-controls=sidebar]');
    expect(toggle?.closest('main')).toBeNull();
    expect(host.querySelector('app-sidebar')?.classList.contains('w-0')).toBe(true);
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('aside')?.hasAttribute('inert')).toBe(true);
    toggle?.click();
    fixture.detectChanges();
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    const sidebar = host.querySelector('aside');
    expect(sidebar?.hasAttribute('inert')).toBe(false);

    expect(sidebar?.querySelector('h1')?.textContent).toContain('Noteeditor');
    expect(sidebar?.textContent).toContain('Recent files');
    expect(sidebar?.textContent).toContain('Most common tags');
    expect(sidebar?.textContent).toContain('No recent files yet');
    expect(sidebar?.querySelector('app-tag-pill')).toBeNull();
    expect(sidebar?.querySelector('button[aria-label="New note"]')).toBeNull();
    expect(host.querySelector('[role=toolbar] button[aria-label="New note"]')).toBeTruthy();
    expect(host.querySelector('main [aria-label="Markdown editor"]')).toBeTruthy();
    toggle?.click();
    fixture.detectChanges();
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar?.hasAttribute('inert')).toBe(true);
    fixture.destroy();
  });

  it('mounts and destroys the editor', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[aria-label="Markdown editor"]')).toBeTruthy();
    expect(host.querySelector('app-save-dialog app-dialog dialog')).toBeTruthy();
    expect(host.querySelector('app-unsaved-dialog app-dialog dialog')).toBeTruthy();
    fixture.destroy();
    expect(host.querySelector('.cm-editor')).toBeNull();
  });

  it('renders the explorer toggle below the editor', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('main footer');

    expect(footer).toBeTruthy();
    expect(footer?.querySelector('[aria-controls=project-explorer]')).toBeTruthy();
    fixture.destroy();
  });

  it('handles Open Note requests during library startup', async () => {
    let resolveExplorer!: (explorer: Explorer) => void;
    let resolveImport!: (filename: string | null) => void;
    let requestOpenNote: (() => void) | undefined;
    const getExplorer = vi.fn(
      () => new Promise<Explorer>((resolve) => (resolveExplorer = resolve)),
    );
    const peekImport = vi.fn(
      () => new Promise<string | null>((resolve) => (resolveImport = resolve)),
    );
    vi.stubGlobal('electronAPI', {
      isMac: false,
      setMoveNoteEnabled: vi.fn().mockResolvedValue(undefined),
      getProjects: vi.fn().mockResolvedValue({
        projects: [{ id: 'default', name: 'Default project' }],
        lastProjectId: 'default',
        lastNoteId: null,
      }),
      getExplorer,
      getSearchableNotes: vi.fn().mockResolvedValue([]),
      takeProjectMenu: vi.fn().mockResolvedValue(null),
      peekImport,
      onProjectMenuAvailable: () => vi.fn(),
      onImportAvailable: () => vi.fn(),
      onOpenNoteRequested: (callback: () => void) => {
        requestOpenNote = callback;
        return vi.fn();
      },
      onMoveNoteRequested: () => vi.fn(),
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector<HTMLDialogElement>(
      'app-open-note-dialog dialog',
    );
    if (!dialog) throw new Error('Expected the Open Note dialog');
    const showModal = vi.fn();
    dialog.showModal = showModal;
    try {
      await vi.waitFor(() => {
        expect(requestOpenNote).toBeTypeOf('function');
      });
      resolveExplorer({ notes: [], folders: [], sort: 'recent' });
      await vi.waitFor(() => {
        expect(peekImport).toHaveBeenCalledOnce();
      });
      requestOpenNote?.();
      resolveImport(null);
      await vi.waitFor(() => {
        expect(showModal).toHaveBeenCalledOnce();
      });
    } finally {
      fixture.destroy();
    }
  });

  it('updates preview during continuous edits and stops updating when idle', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const editor = host.querySelector<HTMLElement>('.cm-editor');
    if (!editor) throw new Error('Editor element not found');
    const view = EditorView.findFromDOM(editor);
    if (!view) throw new Error('Editor not found');
    const preview = Reflect.get(
      fixture.componentInstance,
      'previewMarkdown',
    ) as WritableSignal<string>;
    const setPreview = vi.spyOn(preview, 'set');
    vi.useFakeTimers();
    try {
      view.dispatch({ changes: { from: 0, insert: 'a' } });
      vi.advanceTimersByTime(100);
      view.dispatch({ changes: { from: 1, insert: 'b' } });
      vi.advanceTimersByTime(100);
      expect(preview()).toBe('ab');
      view.dispatch({ changes: { from: 2, insert: 'c' } });
      vi.advanceTimersByTime(200);
      expect(preview()).toBe('abc');
      expect(setPreview).toHaveBeenCalledTimes(2);
      vi.advanceTimersByTime(1000);
      expect(setPreview).toHaveBeenCalledTimes(2);
    } finally {
      fixture.destroy();
      vi.useRealTimers();
    }
  });
});
