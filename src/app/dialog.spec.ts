import { TestBed } from '@angular/core/testing';
import { Dialog } from './dialog';

describe('Dialog', () => {
  it('opens and closes, emitting cancellation on Escape', () => {
    const fixture = TestBed.createComponent(Dialog);
    fixture.componentRef.setInput('labelledBy', 'dialog-title');
    fixture.detectChanges();
    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('dialog');
    if (!dialog) throw new Error('Dialog not found');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const canceled = vi.fn();
    fixture.componentInstance.canceled.subscribe(canceled);

    fixture.componentInstance.show();
    expect(fixture.componentInstance.open).toBe(true);
    expect(dialog.getAttribute('aria-labelledby')).toBe('dialog-title');
    const event = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(fixture.componentInstance.open).toBe(false);
    expect(canceled).toHaveBeenCalledOnce();
    fixture.destroy();
  });
});
