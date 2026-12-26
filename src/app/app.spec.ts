import { ELECTRON_API } from './electron-api';
import { DeferBlockBehavior, DeferBlockState, TestBed } from '@angular/core/testing';
import type { Explorer } from './notes.types';
import { App } from './app';

describe('App', () => {
  it.each([true, false])(
    'reserves window control space on the leftmost pane on macOS: %s',
    (isMac) => {
      TestBed.overrideProvider(ELECTRON_API, {
        useValue: { isMac, getEditorPreferences: vi.fn() },
      });
      const fixture = TestBed.createComponent(App);
      fixture.detectChanges();
      const host = fixture.nativeElement as HTMLElement;

      expect(host.querySelector('#sidebar')?.classList.contains('mac')).toBe(isMac);
      const setPanel = (id: string, expanded: boolean) => {
        const toggle = host.querySelector<HTMLButtonElement>(`[aria-controls="${id}"]`);
        if (!toggle) throw new Error(`Missing toggle for ${id}`);
        if (toggle.getAttribute('aria-expanded') !== String(expanded)) {
          toggle.click();
          fixture.detectChanges();
        }
      };
      setPanel('sidebar', false);
      setPanel('project-explorer', true);
      expect(host.querySelector('#project-explorer')?.classList.contains('mac-inset')).toBe(isMac);
      expect(host.querySelector('main')?.classList.contains('mac-inset')).toBe(false);
      setPanel('project-explorer', false);
      expect(host.querySelector('main')?.classList.contains('mac-inset')).toBe(isMac);
      fixture.destroy();
    },
  );

  it('shows the sidebar empty state when the library is unavailable', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const toggle = host.querySelector<HTMLButtonElement>('[aria-controls=sidebar]');
    expect(toggle?.closest('[role=toolbar]')).toBeTruthy();
    if (toggle?.getAttribute('aria-expanded') === 'true') {
      toggle.click();
      fixture.detectChanges();
    }
    expect(host.querySelector('app-sidebar')?.classList.contains('w-0')).toBe(true);
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('#sidebar')?.hasAttribute('inert')).toBe(true);
    toggle?.click();
    fixture.detectChanges();
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    const sidebar = host.querySelector('#sidebar');
    if (!sidebar) throw new Error('Missing library sidebar');
    expect(sidebar.hasAttribute('inert')).toBe(false);

    expect(sidebar.querySelector('[title="Open project"]')?.textContent).toContain('Project');
    const recent = Array.from(sidebar.querySelectorAll('button')).find(
      (button) => button.textContent.trim() === 'Recent',
    );
    if (!recent) throw new Error('Missing Recent button');
    recent.click();
    fixture.detectChanges();
    expect(recent.getAttribute('aria-pressed')).toBe('true');
    expect(sidebar.querySelector('#common-tags-heading')).toBeNull();
    expect(host.querySelector('#project-explorer')?.textContent).toContain('No notes here yet');
    expect(sidebar.querySelector('app-tag-pill')).toBeNull();
    expect(sidebar.querySelector('button[aria-label="New note"]')).toBeNull();
    expect(host.querySelector('[role=toolbar] button[aria-label="New note"]')).toBeTruthy();
    expect(host.querySelector('main app-editor [aria-label="Markdown editor"]')).toBeTruthy();
    toggle?.click();
    fixture.detectChanges();
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar.hasAttribute('inert')).toBe(true);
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

  it('renders the explorer toggle in the editor toolbar', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const toolbar = (fixture.nativeElement as HTMLElement).querySelector('main [role=toolbar]');

    expect(toolbar).toBeTruthy();
    expect(toolbar?.querySelector('[aria-controls=project-explorer]')).toBeTruthy();
    fixture.destroy();
  });

  it('handles Open Note requests during library startup', async () => {
    const unsubscribe = vi.fn();
    let resolveExplorer!: (explorer: Explorer) => void;
    let resolveImport!: (filename: string | null) => void;
    TestBed.configureTestingModule({ deferBlockBehavior: DeferBlockBehavior.Manual });
    let requestOpenNote: (() => void) | undefined;
    const getExplorer = vi.fn(
      () => new Promise<Explorer>((resolve) => (resolveExplorer = resolve)),
    );
    const peekImport = vi.fn(
      () => new Promise<string | null>((resolve) => (resolveImport = resolve)),
    );
    TestBed.overrideProvider(ELECTRON_API, {
      useValue: {
        isMac: false,
        getEditorPreferences: vi.fn(),
        setMoveNoteEnabled: vi.fn().mockResolvedValue(undefined),
        getProjects: vi.fn().mockResolvedValue({
          projects: [{ id: 'default', name: 'Default project' }],
          lastProjectId: 'default',
          lastNoteId: null,
        }),
        getExplorer,
        takeProjectMenu: vi.fn().mockResolvedValue(null),
        peekImport,
        onProjectMenuAvailable: () => unsubscribe,
        onImportAvailable: () => unsubscribe,
        onOpenNoteRequested: (callback: () => void) => {
          requestOpenNote = callback;
          return unsubscribe;
        },
        onMoveNoteRequested: () => unsubscribe,
      },
    });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const blocks = await fixture.getDeferBlocks();
    // Quick Open follows the editor preview. Leave the unrelated preview deferred.
    await blocks[blocks.length - 1].render(DeferBlockState.Complete);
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
      requestOpenNote?.();
      resolveImport(null);
      await vi.waitFor(() => {
        expect(showModal).toHaveBeenCalledOnce();
      });
    } finally {
      fixture.destroy();
      expect(unsubscribe).toHaveBeenCalledTimes(4);
    }
  });
});

it('announces independent failures without taking editor focus', async () => {
  TestBed.overrideProvider(ELECTRON_API, {
    useValue: {
      getEditorPreferences: vi.fn().mockRejectedValue(new Error('Unavailable')),
      saveEditorPreferences: vi.fn().mockRejectedValue(new Error('Read only')),
    },
  });
  const fixture = TestBed.createComponent(App);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const editor = host.querySelector<HTMLElement>('.cm-content');
  editor?.focus();
  host.querySelector<HTMLButtonElement>('[aria-label="Dark mode"]')?.click();
  await vi.waitFor(() => {
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')?.textContent).toContain(
      'Could not load editor settings',
    );
    expect(host.querySelector('[role=alert]')?.textContent).toContain('Could not save theme');
  });
  expect(document.activeElement).toBe(editor);
  expect(host.querySelector('[role=alert]')?.parentElement?.classList.contains('toast-error')).toBe(
    true,
  );
  expect(
    host.querySelector('[role=status]')?.parentElement?.classList.contains('toast-warning'),
  ).toBe(true);
  host.querySelector<HTMLButtonElement>('[aria-label="Dismiss error"]')?.click();
  fixture.detectChanges();
  expect(host.querySelector('[role=alert]')).toBeNull();
  expect(host.querySelector('[role=status]')).toBeTruthy();
  fixture.destroy();
});
