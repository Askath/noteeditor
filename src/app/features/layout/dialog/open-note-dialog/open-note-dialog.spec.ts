import { TestBed } from '@angular/core/testing';
import type { NoteSummary } from '../../../../notes.types';
import { OpenNoteDialog } from './open-note-dialog';

function note(title: string, notebookId = 'work', projectId = 'work'): NoteSummary {
  return { id: title, title, notebookId, projectId, revision: 1, updatedAt: 1, tags: [] };
}

describe('OpenNoteDialog', () => {
  function setup() {
    const fixture = TestBed.createComponent(OpenNoteDialog);
    fixture.componentRef.setInput('projectId', 'work');
    fixture.componentRef.setInput('explorer', {
      notes: [
        note('Alpha Bird Collection'),
        note('My ABC'),
        note('ABC Recent'),
        note('ABC Older'),
        note('ABC', 'child'),
        note('Outside', 'other', 'other'),
      ],
      folders: [
        { id: 'parent', name: 'Research', parentId: null },
        { id: 'child', name: 'Drafts', parentId: 'parent' },
      ],
      sort: 'name',
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');
    if (!dialog) throw new Error('Expected the open note dialog');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const selected = vi.fn();
    fixture.componentInstance.selected.subscribe(selected);
    fixture.componentInstance.show();
    fixture.detectChanges();
    const search = host.querySelector('input');
    if (!search) throw new Error('Expected the search input');
    const options = () => Array.from(host.querySelectorAll<HTMLElement>('[role=option]'));
    const searchFor = (query: string) => {
      search.value = query;
      search.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const press = (key: string) => {
      search.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
      fixture.detectChanges();
    };
    return { fixture, host, dialog, search, options, searchFor, press, selected };
  }

  it('orders fuzzy title matches and shows nested paths within the current project', () => {
    const { options, searchFor } = setup();
    expect(options()).toHaveLength(5);
    expect(options()[0]?.textContent).toContain('Alpha Bird Collection');
    searchFor(' abc ');
    const labels = options().map((option) => option.firstElementChild?.textContent.trim());
    expect(labels).toEqual(['ABC', 'ABC Recent', 'ABC Older', 'My ABC', 'Alpha Bird Collection']);
    expect(options()[0]?.textContent).toContain('Research / Drafts');
  });

  it('distinguishes duplicate titles by folder', () => {
    const { fixture, options, searchFor } = setup();
    fixture.componentRef.setInput('explorer', {
      notes: [note('ABC'), { ...note('ABC', 'child'), id: 'nested' }],
      folders: [{ id: 'child', name: 'Drafts', parentId: null }],
      sort: 'recent',
    });
    searchFor('ABC');
    expect(options()[0]?.textContent).toContain('Project root');
    expect(options()[1]?.textContent).toContain('Drafts');
  });

  it('selects by keyboard and closes before emitting', () => {
    const { dialog, search, options, searchFor, press, selected } = setup();
    searchFor('abc');
    const next = options().at(1);
    if (!next) throw new Error('Expected a second result');
    next.scrollIntoView = vi.fn();
    press('ArrowDown');
    expect(search.getAttribute('aria-activedescendant')).toBe(options()[1]?.id);
    selected.mockImplementation(() => {
      expect(dialog.open).toBe(false);
    });
    press('Enter');
    expect(selected).toHaveBeenCalledWith('ABC Recent');
  });

  it('distinguishes no matches from an empty project', () => {
    const { fixture, host, searchFor, press, selected } = setup();
    searchFor('Outside');
    expect(host.querySelector('[role=status]')?.textContent).toContain('No matching notes');
    press('Enter');
    expect(selected).not.toHaveBeenCalled();
    fixture.componentRef.setInput('projectId', 'empty');
    fixture.detectChanges();
    expect(host.querySelector('[role=status]')?.textContent).toContain('No notes in this project');
  });
});
