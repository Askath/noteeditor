import { TestBed } from '@angular/core/testing';
import { Footer } from './footer';

describe('Footer', () => {
  it('exposes and toggles the explorer state', () => {
    const fixture = TestBed.createComponent(Footer);
    const component = fixture.componentInstance;
    const toggle = vi.fn();
    component.explorerToggled.subscribe(toggle);
    fixture.componentRef.setInput('explorerOpen', true);
    fixture.detectChanges();
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'footer button',
    );
    if (!button) throw new Error('Expected explorer toggle');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    button.click();
    expect(toggle).toHaveBeenCalledOnce();
  });
});
