import { TestBed } from '@angular/core/testing';
import { Sidebar } from './sidebar';

describe('Sidebar', () => {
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
