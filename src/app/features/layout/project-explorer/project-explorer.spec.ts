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
