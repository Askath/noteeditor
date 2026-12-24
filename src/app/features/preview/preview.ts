import { Component, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';

@Component({
  selector: 'app-preview',
  host: {
    class: 'block min-h-0 min-w-0 flex-1 overflow-auto',
    role: 'region',
    'aria-label': 'Markdown preview',
  },
  templateUrl: './preview.html',
  styleUrl: './preview.css',
})
export class Preview {
  private readonly sanitizer = inject(DomSanitizer);
  readonly markdown = input('');
  readonly html = signal<SafeHtml | null>(null);

  private readonly processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)

    .use(rehypeStringify);

  constructor() {
    effect((onCleanup) => {
      const md = this.markdown();
      let cancelled = false;

      // Verhindert Race Conditions, falls sich markdown schnell hintereinander ändert
      onCleanup(() => {
        cancelled = true;
      });

      if (!md) {
        this.html.set(null);
        return;
      }

      this.processor
        .process(md)
        .then((file) => {
          if (!cancelled) {
            this.html.set(this.sanitizer.bypassSecurityTrustHtml(String(file)));
          }
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            console.error(err);
          }
        });
    });
  }
}
