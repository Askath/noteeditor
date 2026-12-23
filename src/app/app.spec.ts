import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  it('mounts and destroys the editor', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;

    expect(host.querySelector('[aria-label="Markdown editor"]')).toBeTruthy();
    fixture.destroy();
    expect(host.querySelector('.cm-editor')).toBeNull();
  });
});
