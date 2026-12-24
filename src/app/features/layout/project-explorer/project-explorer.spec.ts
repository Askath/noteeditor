import { TestBed } from '@angular/core/testing';
import { ProjectExplorer } from './project-explorer';

describe('ProjectExplorer', () => {
  it('marks the active note and emits the chosen ID', () => {
    const fixture = TestBed.createComponent(ProjectExplorer);
    const component = fixture.componentInstance;
    const selected = vi.fn();
    component.noteSelected.subscribe(selected);
    fixture.componentRef.setInput('projectName', 'Work');
    fixture.componentRef.setInput('activeNoteId', 'one');
    fixture.componentRef.setInput('notes', [
      { id: 'one', title: 'First', updatedAt: 0, projectId: 'work', revision: 1 },
      { id: 'two', title: 'Second', updatedAt: 0, projectId: 'work', revision: 1 },
    ]);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('[aria-current=true]')?.textContent).toContain('First');
    host.querySelectorAll('button')[1].click();
    expect(selected).toHaveBeenCalledWith('two');
  });
});
