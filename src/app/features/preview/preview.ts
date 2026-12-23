import { Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified } from 'unified';

const processor = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize, {
    required: { input: { disabled: true, type: 'checkbox', ariaLabel: 'Task' } },
  })
  .use(rehypeStringify);

@Component({
  selector: 'app-preview',
  host: { class: 'block min-h-0 min-w-0 flex-1 overflow-auto' },
  templateUrl: './preview.html',
  styleUrl: './preview.css',
})
export class Preview {
  private readonly sanitizer = inject(DomSanitizer);
  readonly markdown = input('');
  // The pipeline sanitizes HTML before Angular trusts it, preserving disabled GFM checkboxes.
  protected readonly html = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(String(processor.processSync(this.markdown()))),
  );
}
