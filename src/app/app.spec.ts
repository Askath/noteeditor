import { TestBed } from '@angular/core/testing';
import { EditorView } from '@codemirror/view';
import type { WritableSignal } from '@angular/core';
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

  it('shows the sidebar without tags when the library is unavailable', () => {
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
    expect(sidebar?.textContent).toContain('Meeting notes');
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
