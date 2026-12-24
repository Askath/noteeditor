import { TestBed } from '@angular/core/testing';
import { TagPill } from './tag-pill';

describe('TagPill', () => {
  function render(name: string) {
    const fixture = TestBed.createComponent(TagPill);
    fixture.componentRef.setInput('name', name);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host };
  }

  it('assigns stable colors independent of case and surrounding whitespace', () => {
    const first = render('Ideas');
    const second = render(' ideas ');
    expect(first.host.getAttribute('data-color')).toBe(second.host.getAttribute('data-color'));
    expect(first.host.textContent.trim()).toBe('Ideas');
    first.fixture.destroy();
    second.fixture.destroy();
  });

  it('uses different colors and restores the original color after changing names', () => {
    const { fixture, host } = render('Ideas');
    const color = host.getAttribute('data-color');
    fixture.componentRef.setInput('name', 'Work');
    fixture.detectChanges();
    expect(host.getAttribute('data-color')).not.toBe(color);
    fixture.componentRef.setInput('name', 'Ideas');
    fixture.detectChanges();
    expect(host.getAttribute('data-color')).toBe(color);
    fixture.destroy();
  });

  it('preserves long tag text', () => {
    const name = 'LongTag'.repeat(30);
    const { fixture, host } = render(name);
    expect(host.textContent.trim()).toBe(name);
    fixture.destroy();
  });
});
