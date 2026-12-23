import { TestBed } from '@angular/core/testing';
import { Footer } from './footer';

describe('Footer', () => {
  it('renders an empty footer', () => {
    const fixture = TestBed.createComponent(Footer);
    fixture.detectChanges();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('footer');

    expect(footer).toBeTruthy();
    expect(footer?.textContent?.trim()).toBe('');
    fixture.destroy();
  });
});
