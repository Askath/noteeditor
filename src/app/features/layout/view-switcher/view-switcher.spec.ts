import { TestBed } from '@angular/core/testing';
import { ViewSwitcher } from './view-switcher';

describe('ViewSwitcher', () => {
  it('selects each view and marks the active button', () => {
    const fixture = TestBed.createComponent(ViewSwitcher);
    fixture.detectChanges();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    expect(buttons).toHaveLength(3);
    expect(buttons[1].getAttribute('aria-pressed')).toBe('true');
    buttons[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mode()).toBe('editor');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    expect(buttons[1].getAttribute('aria-pressed')).toBe('false');
    buttons[2].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.mode()).toBe('preview');
    expect(buttons[2].getAttribute('aria-pressed')).toBe('true');
    fixture.destroy();
  });
});
