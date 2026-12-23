import { Component, ElementRef, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-save-dialog',
  template: `
    <dialog
      #dialog
      aria-labelledby="save-title"
      (cancel)="cancel()"
      class="m-auto rounded border border-gray-300 p-6"
    >
      <form (submit)="submit($event, title.value)">
        <h2 id="save-title" class="text-lg font-semibold">Save note</h2>
        <label for="note-title" class="block">Note title</label>
        <input
          #title
          id="note-title"
          name="title"
          required
          autofocus
          class="border border-gray-500 p-2"
        />
        <div class="mt-4 flex gap-3">
          <button type="submit" class="rounded bg-blue-700 px-3 py-2 text-white">Save</button>
          <button type="button" (click)="cancel()" class="rounded border border-gray-500 px-3 py-2">
            Cancel
          </button>
        </div>
      </form>
    </dialog>
  `,
})
export class SaveDialog {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  readonly submitted = output<string>();
  readonly canceled = output();

  get open(): boolean {
    return this.dialog().nativeElement.open;
  }

  show(): void {
    this.dialog().nativeElement.showModal();
  }

  protected submit(event: Event, title: string): void {
    event.preventDefault();
    if (!title.trim()) return;
    this.dialog().nativeElement.close();
    this.submitted.emit(title.trim());
  }

  protected cancel(): void {
    this.dialog().nativeElement.close();
    this.canceled.emit();
  }
}
