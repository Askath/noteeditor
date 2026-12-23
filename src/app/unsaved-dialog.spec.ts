import { TestBed } from '@angular/core/testing';
import { UnsavedDialog } from './unsaved-dialog';

describe('UnsavedDialog', () => {
  it.each([
    ['Save', 'saved'],
    ['Discard', 'discarded'],
    ['Cancel', 'canceled'],
  ] as const)('closes and emits the %s choice', (label, event) => {
    const fixture = TestBed.createComponent(UnsavedDialog);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');
    const button = Array.from(host.querySelectorAll('button')).find(
      (candidate) => candidate.textContent.trim() === label,
    );
    if (!dialog || !button) throw new Error('Unsaved dialog elements not found');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const emitted = vi.fn();
    fixture.componentInstance[event].subscribe(emitted);

    fixture.componentInstance.show();
    button.click();
    expect(emitted).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.open).toBe(false);
    fixture.destroy();
  });
});
