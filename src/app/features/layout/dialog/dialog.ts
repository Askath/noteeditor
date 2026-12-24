import { Component, ElementRef, input, output, viewChild } from '@angular/core';

@Component({
  selector: 'app-dialog',
  template: `
    <dialog
      #dialog
      [attr.aria-labelledby]="labelledBy()"
      (cancel)="cancel($event)"
      class="m-auto rounded border border-gray-300 p-6"
    >
      <ng-content />
    </dialog>
  `,
})
export class Dialog {
  readonly labelledBy = input.required<string>();
  readonly cancelable = input(true);
  readonly canceled = output();
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  get open(): boolean {
    return this.dialog().nativeElement.open;
  }

  show(): void {
    this.dialog().nativeElement.showModal();
  }

  close(): void {
    this.dialog().nativeElement.close();
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    if (!this.cancelable()) return;
    this.close();
    this.canceled.emit();
  }
}
