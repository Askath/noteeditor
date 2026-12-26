import {
  type AfterViewInit,
  Component,
  computed,
  inject,
  ElementRef,
  input,
  signal,
} from '@angular/core';

@Component({
  selector: 'app-pane-handle',
  template: '',
  host: {
    role: 'separator',
    tabindex: '0',
    'aria-orientation': 'vertical',
    '[attr.aria-label]': 'label()',
    '[attr.aria-valuemin]': 'minimum()',
    '[attr.aria-valuemax]': 'maximum()',
    '[attr.aria-valuenow]': 'value()',
    '(keydown)': 'key($event)',
    '(pointerdown)': 'start($event)',
    '(pointermove)': 'drag($event)',
    '(dblclick)': 'reset()',
  },
})
export class PaneHandle implements AfterViewInit {
  readonly label = input.required<string>();
  readonly pane = input.required<'folder' | 'note'>();
  protected readonly minimum = computed(() => (this.pane() === 'folder' ? 175 : 195));
  protected readonly maximum = computed(() => (this.pane() === 'folder' ? 310 : 370));
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly value = signal(0);
  ngAfterViewInit(): void {
    const width = Number(localStorage.getItem('notebooks.width.' + this.pane()));
    queueMicrotask(() => {
      if (width) this.apply(width);
      else this.value.set(this.width());
    });
  }
  private width() {
    return this.element.previousElementSibling?.getBoundingClientRect().width ?? 0;
  }
  private apply(width: number) {
    const value = Math.round(Math.max(this.minimum(), Math.min(this.maximum(), width)));
    this.element.parentElement?.style.setProperty(
      '--' + this.pane() + '-preferred',
      value.toString() + 'px',
    );
    this.value.set(value);
  }
  protected start(event: PointerEvent) {
    if (event.button !== 0 || !event.isPrimary) return;
    this.element.setPointerCapture(event.pointerId);
    this.element.focus();
    this.element.onlostpointercapture = () => {
      this.store();
    };
  }
  protected drag(event: PointerEvent) {
    if (!this.element.hasPointerCapture(event.pointerId)) return;
    const box = this.element.previousElementSibling?.getBoundingClientRect();
    if (box) this.apply(event.clientX - box.left);
  }
  private store() {
    localStorage.setItem('notebooks.width.' + this.pane(), String(this.value()));
  }
  protected reset() {
    this.element.parentElement?.style.removeProperty('--' + this.pane() + '-preferred');
    localStorage.removeItem('notebooks.width.' + this.pane());
    this.value.set(this.width());
  }
  protected key(event: KeyboardEvent) {
    const widths: Record<string, number> = {
      Home: this.minimum(),
      End: this.maximum(),
      ArrowLeft: this.width() - 10,
      ArrowRight: this.width() + 10,
    };
    if (!Object.hasOwn(widths, event.key)) return;
    event.preventDefault();
    this.apply(widths[event.key]);
    this.store();
  }
}
