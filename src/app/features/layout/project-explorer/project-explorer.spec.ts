import { TestBed } from '@angular/core/testing';
import type { NoteSummary } from '../../../notes.types';
import { ProjectExplorer } from './project-explorer';

const notes: NoteSummary[] = [
  {
    id: 'one',
    title: 'alpha',
    updatedAt: 0,
    projectId: 'work',
    notebookId: 'work',
    revision: 1,
    tags: [],
  },
  {
    id: 'two',
    title: 'Zeta',
    updatedAt: 1,
    projectId: 'work',
    notebookId: 'work',
    revision: 1,
    tags: [],
  },
  {
    id: 'three',
    title: 'Nested',
    updatedAt: 2,
    projectId: 'work',
    notebookId: 'inner',
    revision: 1,
    tags: [],
  },
];

describe('ProjectExplorer', () => {
  it('searches exact tag filters and returns matching notes across folders', () => {
    const fixture = TestBed.createComponent(ProjectExplorer);
    fixture.componentRef.setInput('projectId', 'work');
    fixture.componentRef.setInput('explorer', {
      notes: [
        { ...notes[0], tags: ['Work', 'Ideas'] },
        { ...notes[1], tags: ['Work'] },
        { ...notes[2], tags: ['Ideas'] },
      ],
      sort: 'recent',
      folders: [{ id: 'inner', name: 'Inner', parentId: null }],
    });
    fixture.componentInstance.tagFilterChanged.subscribe((query) => {
      fixture.componentRef.setInput('tagFilter', query);
      fixture.detectChanges();
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const search = host.querySelector<HTMLInputElement>(
      'input[aria-label="Search titles and tags"]',
    );
    if (!search) throw new Error('Expected the tag search input');
    search.value = '#work #ideas';
    search.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const matchingNotes = Array.from(host.querySelectorAll('button[draggable]'));
    expect(matchingNotes).toHaveLength(1);
    expect(matchingNotes[0]?.textContent).toContain('alpha');
    expect(host.textContent).not.toContain('Zeta');
    expect(host.textContent).not.toContain('Nested');
  });

  it('matches partial titles across folders and requires every supplied tag', () => {
    const fixture = TestBed.createComponent(ProjectExplorer);
    fixture.componentRef.setInput('projectId', 'work');
    fixture.componentRef.setInput('explorer', {
      notes: notes.map((note) => ({ ...note, tags: ['Work'] })),
      sort: 'recent',
      folders: [{ id: 'inner', name: 'Inner', parentId: null }],
    });
    const host = fixture.nativeElement as HTMLElement;
    for (const query of ['EST', '#work EST']) {
      fixture.componentRef.setInput('tagFilter', query);
      fixture.detectChanges();
      const rows = host.querySelectorAll('button[draggable]');
      expect(rows).toHaveLength(1);
      expect(rows[0].textContent).toContain('Nested');
    }
    fixture.componentRef.setInput('tagFilter', '#work #missing EST');
    fixture.detectChanges();
    expect(host.querySelectorAll('button[draggable]')).toHaveLength(0);
  });

  it('marks the active note and emits the chosen ID', () => {
    const fixture = TestBed.createComponent(ProjectExplorer);
    const selected = vi.fn();
    fixture.componentInstance.noteSelected.subscribe(selected);
    fixture.componentRef.setInput('projectName', 'Work');
    fixture.componentRef.setInput('projectId', 'work');
    fixture.componentRef.setInput('activeNoteId', 'one');
    fixture.componentRef.setInput('explorer', { notes, folders: [], sort: 'recent' });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[aria-current=true]')?.textContent).toContain('alpha');
    const note = host.querySelector<HTMLButtonElement>('[draggable=true]');
    if (!note) throw new Error('Expected a note button');
    note.click();
    expect(selected).toHaveBeenCalledWith('two');
  });

  it('sorts siblings by name and reveals nested notes when their folders open', () => {
    const fixture = TestBed.createComponent(ProjectExplorer);
    fixture.componentRef.setInput('projectId', 'work');
    fixture.componentRef.setInput('explorer', {
      notes,
      sort: 'name',
      folders: [
        { id: 'outer', name: 'Outer', parentId: null },
        { id: 'inner', name: 'Inner', parentId: 'outer' },
      ],
    });
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const visibleNotes = () =>
      Array.from(host.querySelectorAll('[draggable=true]'), (note) => note.textContent);
    expect(visibleNotes()[0]).toContain('alpha');
    expect(host.textContent).not.toContain('Nested');

    const outer = host.querySelector<HTMLButtonElement>(
      'button[aria-expanded=false][aria-pressed]',
    );
    if (!outer) throw new Error('Expected the outer folder');
    outer.click();
    fixture.detectChanges();
    const inner = host.querySelector<HTMLButtonElement>(
      'button[aria-expanded=false][aria-pressed]',
    );
    if (!inner) throw new Error('Expected the inner folder');
    inner.click();
    fixture.detectChanges();
    expect(visibleNotes()[0]).toContain('Nested');
  });
});

it('keeps the explorer inert when collapsed', () => {
  const fixture = TestBed.createComponent(ProjectExplorer);
  fixture.componentRef.setInput('visible', false);
  fixture.detectChanges();
  const aside = (fixture.nativeElement as HTMLElement).querySelector('.explorer-panel');
  expect(aside?.hasAttribute('inert')).toBe(true);
  fixture.componentRef.setInput('visible', true);
  fixture.detectChanges();
  expect(aside?.hasAttribute('inert')).toBe(false);
  fixture.destroy();
});

it('preserves order and navigation across offscreen groups', () => {
  const fixture = TestBed.createComponent(ProjectExplorer);
  fixture.componentRef.setInput('projectId', 'work');
  fixture.componentRef.setInput('explorer', {
    folders: [],
    sort: 'name',
    notes: Array.from({ length: 105 }, (_, i) => ({
      ...notes[0],
      id: String(i),
      title: 'Record ' + String(i),
    })),
  });
  const select = vi.fn();
  fixture.componentInstance.noteSelected.subscribe(select);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const rows = host.querySelectorAll<HTMLButtonElement>('button[draggable=true]');
  expect(rows).toHaveLength(105);
  rows[100].click();
  expect(select).toHaveBeenCalledWith('100');
  fixture.destroy();
});
