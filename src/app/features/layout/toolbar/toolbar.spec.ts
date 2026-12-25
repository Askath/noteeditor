import { TestBed } from '@angular/core/testing';
import { Toolbar } from './toolbar';

describe('Toolbar', () => {
  it('emits New note from the toolbar', () => {
    const fixture = TestBed.createComponent(Toolbar);
    const newNote = vi.fn();
    fixture.componentRef.instance.newNote.subscribe(newNote);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const button = host.querySelector<HTMLButtonElement>('[aria-label="New note"]');
    if (!button) throw new Error('Expected the New note button');
    expect(button.getAttribute('aria-label')).toBe('New note');
    expect(button.textContent.trim()).toBe('');
    button.click();
    expect(newNote).toHaveBeenCalledOnce();
  });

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

it('emits theme toggle and exposes current dark mode', () => {
  const fixture = TestBed.createComponent(Toolbar);
  const toggled = vi.fn();
  fixture.componentInstance.themeToggled.subscribe(toggled);
  fixture.componentRef.setInput('dark', true);
  fixture.detectChanges();
  const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
    '[aria-label="Dark mode"]',
  );
  expect(button?.getAttribute('aria-pressed')).toBe('true');
  button?.click();
  expect(toggled).toHaveBeenCalledOnce();
  fixture.componentRef.setInput('dark', false);
  fixture.detectChanges();
  expect(button?.getAttribute('aria-pressed')).toBe('false');
  fixture.destroy();
});

it('offers zoom beside the theme control only when preview is visible', () => {
  const fixture = TestBed.createComponent(Toolbar);
  fixture.detectChanges();
  const host = fixture.nativeElement as HTMLElement;
  const zoom = host.querySelector('[aria-label="Preview zoom"]');
  expect(zoom?.nextElementSibling?.getAttribute('aria-label')).toBe('Dark mode');
  zoom?.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]')?.click();
  fixture.detectChanges();
  expect(zoom?.textContent).toContain('110%');
  fixture.componentInstance.mode.set('editor');
  fixture.detectChanges();
  expect(host.querySelector('[aria-label="Preview zoom"]')).toBeNull();
  fixture.destroy();
});
