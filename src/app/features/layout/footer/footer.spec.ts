import { TestBed } from '@angular/core/testing';
import { Footer } from './footer';
import { Toolbar } from '../toolbar/toolbar';

describe('Workspace controls', () => {
  it('exposes and toggles the explorer state in the toolbar', () => {
    const fixture = TestBed.createComponent(Toolbar);
    fixture.componentRef.setInput('explorer', true);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button[aria-controls="project-explorer"]',
    );
    if (!button) throw new Error('Expected explorer toggle');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    button.click();
    expect(fixture.componentInstance.explorer()).toBe(false);
  });
  it('announces dirty state separately from word count', () => {
    const fixture = TestBed.createComponent(Footer);
    fixture.componentRef.setInput('dirty', true);
    fixture.componentRef.setInput('words', 1);
    fixture.detectChanges();
    const footer = fixture.nativeElement as HTMLElement;
    expect(footer.querySelector('[aria-live]')?.textContent).toContain('Unsaved changes');
    expect(footer.textContent).toContain('1 word');
  });
});
