import { Component, effect, inject, input, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import rehypeSanitize from 'rehype-sanitize';
import rehypeStringify from 'rehype-stringify';
import remarkGfm from 'remark-gfm';
import remarkParse from 'remark-parse';
import remarkRehype from 'remark-rehype';
import { unified, type Plugin } from 'unified';

const markdownToHtml = unified()
  .use(remarkParse)
  .use(remarkGfm)
  .use(remarkRehype)
  .use(rehypeSanitize);

const decoratePreview: Plugin<[], ReturnType<typeof markdownToHtml.runSync>> = () => (tree) => {
  for (const node of tree.children) {
    labelTaskCheckboxes(node);
    if (node.type !== 'element' || !node.position) continue;
    node.properties['dataSourceLine'] = node.position.start.line;
  }
};

type HtmlNode = ReturnType<typeof markdownToHtml.runSync>['children'][number];

function labelTaskCheckboxes(node: HtmlNode): void {
  if (node.type !== 'element') return;
  if (node.tagName === 'input' && node.properties.type === 'checkbox') {
    node.properties.ariaLabel = 'Task';
  }
  node.children.forEach(labelTaskCheckboxes);
}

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

  private readonly processor = markdownToHtml().use(decoratePreview).use(rehypeStringify);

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
