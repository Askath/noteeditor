import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  afterEach(() => vi.unstubAllGlobals());

  it.each([true, false])('shows a custom title bar only on macOS: %s', (isMac) => {
    vi.stubGlobal('electronAPI', { isMac });
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(!!host.querySelector('.titlebar')).toBe(isMac);
    fixture.destroy();
  });

  it('shows the sidebar and sample entries beside the editor', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const toggle = host.querySelector<HTMLButtonElement>('[aria-controls=sidebar]');
    expect(toggle?.closest('main')).toBeNull();
    expect(host.querySelector('app-sidebar')?.classList.contains('w-0')).toBe(true);
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(host.querySelector('aside')?.hasAttribute('inert')).toBe(true);
    toggle?.click();
    fixture.detectChanges();
    expect(toggle?.getAttribute('aria-expanded')).toBe('true');
    const sidebar = host.querySelector('aside');
    expect(sidebar?.hasAttribute('inert')).toBe(false);

    expect(sidebar?.querySelector('h1')?.textContent).toContain('Noteeditor');
    expect(sidebar?.textContent).toContain('Recent files');
    expect(sidebar?.textContent).toContain('Most common tags');
    expect(sidebar?.textContent).toContain('Meeting notes');
    expect(sidebar?.textContent).toContain('Ideas');
    expect(sidebar?.querySelector('button')?.textContent).toContain('New note');
    expect(host.querySelector('main [aria-label="Markdown editor"]')).toBeTruthy();
    toggle?.click();
    fixture.detectChanges();
    expect(toggle?.getAttribute('aria-expanded')).toBe('false');
    expect(sidebar?.hasAttribute('inert')).toBe(true);
    fixture.destroy();
  });

  it('mounts and destroys the editor', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[aria-label="Markdown editor"]')).toBeTruthy();
    expect(host.querySelector('app-save-dialog app-dialog dialog')).toBeTruthy();
    expect(host.querySelector('app-unsaved-dialog app-dialog dialog')).toBeTruthy();
    fixture.destroy();
    expect(host.querySelector('.cm-editor')).toBeNull();
  });

  it('renders an empty footer below the editor', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const footer = (fixture.nativeElement as HTMLElement).querySelector('main footer');

    expect(footer).toBeTruthy();
    expect(footer?.textContent?.trim()).toBe('');
    fixture.destroy();
  });
});
