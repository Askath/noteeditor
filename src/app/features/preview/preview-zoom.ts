import { Service, signal } from '@angular/core';

@Service()
export class PreviewZoom {
  readonly minimum = 50;
  readonly maximum = 200;
  private readonly percentage = signal(100);
  readonly value = this.percentage.asReadonly();

  step(direction: -1 | 1): void {
    this.percentage.update((value) =>
      Math.max(this.minimum, Math.min(this.maximum, value + direction * 10)),
    );
  }

  reset(): void {
    this.percentage.set(100);
  }
}
