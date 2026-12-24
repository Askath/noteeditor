import { TestBed } from '@angular/core/testing';
import { Toolbar } from './toolbar';

describe('Toolbar', () => {
  it('passes the selected view through the view switcher', () => {
    const fixture = TestBed.createComponent(Toolbar);
    fixture.detectChanges();
    const preview = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '[aria-label="Preview only"]',
    );
    preview?.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mode()).toBe('preview');
    expect(preview?.getAttribute('aria-pressed')).toBe('true');
    fixture.destroy();
  });
});
