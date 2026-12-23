import { TestBed } from '@angular/core/testing';
import { SaveDialog } from './save-dialog';

describe('SaveDialog', () => {
  it('resets the form, rejects blank titles and emits trimmed titles', () => {
    const fixture = TestBed.createComponent(SaveDialog);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');
    const form = host.querySelector('form');
    const input = host.querySelector('input');
    if (!dialog || !form || !input) throw new Error('Save dialog elements not found');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const submitted = vi.fn();
    fixture.componentInstance.submitted.subscribe(submitted);

    input.value = 'old title';
    fixture.componentInstance.show();
    expect(input.value).toBe('');
    input.value = '   ';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(submitted).not.toHaveBeenCalled();
    expect(fixture.componentInstance.open).toBe(true);
    input.value = '  Note  ';
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    expect(submitted).toHaveBeenCalledWith('Note');
    expect(fixture.componentInstance.open).toBe(false);
    fixture.destroy();
  });

  it('emits cancellation when the cancel button or Escape is used', () => {
    const fixture = TestBed.createComponent(SaveDialog);
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');
    const cancelButton = host.querySelector<HTMLButtonElement>('button[type="button"]');
    if (!dialog || !cancelButton) throw new Error('Save dialog elements not found');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const canceled = vi.fn();
    fixture.componentInstance.canceled.subscribe(canceled);

    fixture.componentInstance.show();
    cancelButton.click();
    fixture.componentInstance.show();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(canceled).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.open).toBe(false);
    fixture.destroy();
  });
});
