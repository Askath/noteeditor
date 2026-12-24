import { TestBed } from '@angular/core/testing';
import { faSun, faMoon } from '@fortawesome/free-solid-svg-icons';
import { Icon } from './icon';

it('updates the decorative icon when the theme changes', () => {
  const fixture = TestBed.createComponent(Icon);
  const host = fixture.nativeElement as HTMLElement;
  for (const definition of [faSun, faMoon]) {
    fixture.componentRef.setInput('icon', definition);
    fixture.detectChanges();
    expect(host.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
    expect(host.querySelector('path')?.getAttribute('d')).toBe(definition.icon[4]);
  }
});
