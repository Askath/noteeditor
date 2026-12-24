import { TestBed } from '@angular/core/testing';
import { ImportDialog } from './import-dialog';

describe('ImportDialog', () => {
  it('selects the requested default and emits the confirmed project', () => {
    const fixture = TestBed.createComponent(ImportDialog);
    const host = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    // jsdom does not implement modal dialogs.
    const dialog = host.querySelector('dialog');
    if (!dialog) throw new Error('Expected import dialog');
    dialog.showModal = () => {
      dialog.open = true;
    };
    dialog.close = () => {
      dialog.open = false;
    };
    const selected = vi.fn();
    fixture.componentInstance.confirmed.subscribe(selected);
    fixture.componentInstance.show(
      'Note.md',
      [
        { id: 'default', name: 'Default project' },
        { id: 'work', name: 'Work' },
      ],
      'work',
    );
    fixture.detectChanges();
    const select = host.querySelector('select');
    const form = host.querySelector('form');
    if (!select || !form) throw new Error('Expected project form');
    expect(select.value).toBe('work');
    select.value = 'default';
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    expect(selected).toHaveBeenCalledWith('default');
    fixture.componentInstance.show(
      'Another.md',
      [
        { id: 'default', name: 'Default project' },
        { id: 'work', name: 'Work' },
      ],
      'work',
    );
    fixture.detectChanges();
    expect(select.value).toBe('work');
  });
});
