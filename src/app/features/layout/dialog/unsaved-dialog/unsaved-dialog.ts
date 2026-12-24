import { Component, output, viewChild } from '@angular/core';
import { Dialog } from '../dialog';

@Component({
  selector: 'app-unsaved-dialog',
  imports: [Dialog],
  template: `
    <app-dialog labelledBy="unsaved-title" (canceled)="canceled.emit()">
      <h2 id="unsaved-title" class="text-lg font-semibold">Unsaved changes</h2>
      <p class="mt-2">Save changes before leaving this note?</p>
      <div class="mt-4 flex gap-3">
        <button
          type="button"
          (click)="choose('save')"
          class="rounded bg-accent px-3 py-2 text-on-accent"
        >
          Save
        </button>
        <button
          type="button"
          (click)="choose('discard')"
          class="rounded border border-gray-500 px-3 py-2"
        >
          Discard
        </button>
        <button
          type="button"
          (click)="choose('cancel')"
          class="rounded border border-gray-500 px-3 py-2"
        >
          Cancel
        </button>
      </div>
    </app-dialog>
  `,
})
export class UnsavedDialog {
  private readonly dialog = viewChild.required(Dialog);
  readonly saved = output();
  readonly discarded = output();
  readonly canceled = output();

  get open(): boolean {
    return this.dialog().open;
  }

  show(): void {
    this.dialog().show();
  }

  protected choose(action: 'save' | 'discard' | 'cancel'): void {
    this.dialog().close();
    if (action === 'save') this.saved.emit();
    else if (action === 'discard') this.discarded.emit();
    else this.canceled.emit();
  }
}
