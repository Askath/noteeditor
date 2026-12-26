import { TestBed } from '@angular/core/testing';
import type { NoteSummary } from '../../../notes.types';
import { Sidebar } from './sidebar';

function note(title: string, updatedAt: number, tags: string[] = []): NoteSummary {
  return {
    id: title,
    projectId: 'work',
    notebookId: 'work',
    title,
    revision: 1,
    updatedAt,
    tags,
  };
}

describe('Sidebar', () => {
  it('shows five most recently updated notes and opens the selected note', () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('expanded', true);
    fixture.componentRef.setInput('notes', [
      note('One', 1),
      note('Six', 6),
      note('Three', 3),
      note('Five', 5),
      note('Two', 2),
      note('Four', 4),
    ]);
    fixture.componentRef.setInput('section', 'recent');
    const selected = vi.fn();
    fixture.componentInstance.noteSelected.subscribe(selected);
    fixture.detectChanges();

    const sidebar = fixture.nativeElement as HTMLElement;
    const recent = sidebar.querySelectorAll(
      'section[aria-labelledby="recent-files-heading"] button',
    );
    expect(Array.from(recent, (button) => button.textContent.trim())).toEqual([
      'Six',
      'Five',
      'Four',
      'Three',
      'Two',
    ]);
    (recent[0] as HTMLButtonElement).click();
    expect(selected).toHaveBeenCalledWith('Six');
  });

  it('shows an empty state when project has no saved notes', () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('expanded', true);
    fixture.componentRef.setInput('section', 'recent');
    fixture.detectChanges();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('No recent files yet');
  });

  it('ranks all tags by frequency and exposes them as buttons', () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('expanded', true);
    fixture.componentRef.setInput('notes', [
      note('First', 2, ['Zeta', 'Echo', 'Delta', 'Charlie', 'Bravo', 'Alpha', 'Foxtrot']),
      note('Second', 1, ['zeta']),
    ]);
    fixture.detectChanges();
    const sidebar = fixture.nativeElement as HTMLElement;
    const tags = sidebar.querySelectorAll('section[aria-labelledby="common-tags-heading"] button');
    expect(Array.from(tags, (tag) => tag.querySelector('span')?.textContent)).toEqual([
      'Zeta',
      'Alpha',
      'Bravo',
      'Charlie',
      'Delta',
      'Echo',
      'Foxtrot',
    ]);
    expect(tags[0].querySelector('small')?.textContent).toBe('2');
    expect(tags[0].hasAttribute('aria-label')).toBe(false);
  });

  it('hides sidebar content when minimized and shows it when expanded', () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.detectChanges();
    const content = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '.sidebar-content',
    );
    if (!content) throw new Error('Sidebar content not found');

    expect(content.hidden).toBe(true);
    fixture.componentRef.setInput('expanded', true);
    fixture.detectChanges();
    expect(content.hidden).toBe(false);
    fixture.componentRef.setInput('expanded', false);
    fixture.detectChanges();
    expect(content.hidden).toBe(true);
    fixture.destroy();
  });
});
