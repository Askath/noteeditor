import { TestBed } from '@angular/core/testing';
import { Sidebar } from './sidebar';

describe('Sidebar', () => {
  it('ranks the six most-used tags and exposes them as buttons', () => {
    const fixture = TestBed.createComponent(Sidebar);
    fixture.componentRef.setInput('expanded', true);
    fixture.componentRef.setInput('notes', [
      { tags: ['Zeta', 'Echo', 'Delta', 'Charlie', 'Bravo', 'Alpha', 'Foxtrot'] },
      { tags: ['zeta'] },
    ]);
    fixture.detectChanges();
    const sidebar = fixture.nativeElement as HTMLElement;
    const tags = sidebar.querySelectorAll('section[aria-labelledby="common-tags-heading"] button');
    expect(Array.from(tags, (tag) => tag.textContent.trim())).toEqual([
      'Zeta',
      'Alpha',
      'Bravo',
      'Charlie',
      'Delta',
      'Echo',
    ]);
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
