import { renderMarkdown } from './render-markdown';
import { Component, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

@Component({
  selector: 'app-preview',
  host: {
    class: 'block min-h-0 min-w-0 flex-1 overflow-auto',
    role: 'region',
    'aria-label': 'Markdown preview',
    '(wheel)': 'onWheel($event)',
  },
  templateUrl: './preview.html',
  styleUrl: './preview.css',
})
export class Preview {
  private readonly sanitizer = inject(DomSanitizer);
  readonly zoom = signal(100);

  protected adjustZoom(delta: number): void {
    this.zoom.update((value) => Math.max(50, Math.min(200, value + delta)));
  }

  protected onWheel(event: WheelEvent): void {
    if (!event.metaKey || !event.deltaY) return;
    event.preventDefault();
    this.adjustZoom(event.deltaY < 0 ? 10 : -10);
  }

  readonly markdown = input('');
  readonly theme = input('dark');
  readonly html = signal<SafeHtml | null>(null);

  constructor() {
    effect((onCleanup) => {
      const md = this.markdown();
      const theme = this.theme();
      let cancelled = false;

      onCleanup(() => {
        cancelled = true;
      });

      if (!md) {
        this.html.set(null);
        return;
      }

      void renderMarkdown(md, theme)
        .then((rendered) => {
          if (!cancelled) this.html.set(this.sanitizer.bypassSecurityTrustHtml(rendered));
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            console.error(err);
          }
        });
    });
  }
}
