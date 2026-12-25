import { TestBed } from '@angular/core/testing';
import { EditorView } from '@codemirror/view';
import type { WritableSignal } from '@angular/core';
import { Editor } from './editor';

describe('Editor', () => {
  it('reports edits and replaces the document without marking the new note dirty', () => {
    const fixture = TestBed.createComponent(Editor);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const changed = vi.fn();
    component.edited.subscribe(changed);
    const host = fixture.nativeElement as HTMLElement;
    const element = host.querySelector<HTMLElement>('.cm-editor');
    if (!element) throw new Error('Editor element not found');
    EditorView.findFromDOM(element)?.dispatch({ changes: { from: 0, insert: 'draft' } });
    expect(component.markdown).toBe('draft');
    component.load('next note');
    expect(component.markdown).toBe('next note');
    expect(changed).toHaveBeenCalledOnce();
    fixture.destroy();
  });

  it('updates preview during continuous edits and stops updating when idle', () => {
    const fixture = TestBed.createComponent(Editor);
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

it('limits the splitter and only exposes it in split view', () => {
  const fixture = TestBed.createComponent(Editor);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const divider = host.querySelector<HTMLElement>('[role=separator]');
  if (!divider) throw new Error('Missing divider');
  for (const [key, value] of [
    ['ArrowLeft', '45'],
    ['End', '75'],
    ['Home', '25'],
  ]) {
    divider.dispatchEvent(new KeyboardEvent('keydown', { key }));
    fixture.detectChanges();
    expect(divider.getAttribute('aria-valuenow')).toBe(value);
  }
  fixture.componentInstance.viewMode.set('preview');
  fixture.detectChanges();
  expect(host.querySelector('[role=separator]')).toBeNull();
  fixture.destroy();
});
