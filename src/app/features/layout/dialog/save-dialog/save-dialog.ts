import { Component, ElementRef, output, viewChild } from '@angular/core';
import { Dialog } from '../dialog';

@Component({
  selector: 'app-save-dialog',
  imports: [Dialog],
  template: `
    <app-dialog labelledBy="save-title" (canceled)="canceled.emit()">
      <form #form (submit)="submit($event, title.value)">
        <h2 id="save-title" class="text-lg font-semibold">Save note</h2>
        <label for="note-title" class="block">Note title</label>
        <input
          #title
          id="note-title"
          name="title"
          required
          class="w-full border border-gray-500 p-2"
        />
        <div class="mt-4 flex gap-3">
          <button type="submit" class="rounded bg-accent px-3 py-2 text-on-accent">Save</button>
          <button type="button" (click)="cancel()" class="rounded border border-gray-500 px-3 py-2">
            Cancel
          </button>
        </div>
      </form>
    </app-dialog>
  `,
})
export class SaveDialog {
  private readonly dialog = viewChild.required(Dialog);
  private readonly form = viewChild.required<ElementRef<HTMLFormElement>>('form');
  private readonly titleInput = viewChild.required<ElementRef<HTMLInputElement>>('title');
  readonly submitted = output<string>();
  readonly canceled = output();

  get open(): boolean {
    return this.dialog().open;
  }

  show(): void {
    this.form().nativeElement.reset();
    this.dialog().show();
    this.titleInput().nativeElement.focus();
  }

  protected submit(event: Event, title: string): void {
    event.preventDefault();
    if (!title.trim()) return;
    this.dialog().close();
    this.submitted.emit(title.trim());
  }

  protected cancel(): void {
    this.dialog().close();
    this.canceled.emit();
  }
}
