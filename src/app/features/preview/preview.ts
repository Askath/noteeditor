import { resolveTheme } from '../../themes/themes';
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
    if (node.tagName === 'pre') node.properties.className = ['code-block'];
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
  readonly theme = input('dark');
  readonly html = signal<SafeHtml | null>(null);

  private readonly processor = markdownToHtml().use(decoratePreview).use(rehypeStringify);
  private nextDiagramId = 0;

  constructor() {
    effect((onCleanup) => {
      const md = this.markdown();
      this.theme();
      let cancelled = false;

      // Verhindert Race Conditions, falls sich markdown schnell hintereinander ändert
      onCleanup(() => {
        cancelled = true;
      });

      if (!md) {
        this.html.set(null);
        return;
      }

      // Preserve source line numbers for scroll sync while excluding YAML from Markdown.
      const block = /^---[ \t]*\r?\n([\s\S]*?)(?<=\n)---[ \t]*(?=\r?\n|$)/.exec(md);
      const body = block ? block[0].replace(/[^\n]/g, '') + md.slice(block[0].length) : md;
      void this.processor
        .process(body)
        .then(async (file) => {
          const rendered = await this.renderContent(String(file), block?.[1].replace(/\r?\n$/, ''));
          if (!cancelled) this.html.set(this.sanitizer.bypassSecurityTrustHtml(rendered));
        })
        .catch((err: unknown) => {
          if (!cancelled) {
            console.error(err);
          }
        });
    });
  }

  private async renderContent(content: string, yaml?: string): Promise<string> {
    const document = new DOMParser().parseFromString(content, 'text/html');
    if (yaml !== undefined) {
      const pre = document.createElement('pre');
      pre.className = 'code-block front-matter';
      pre.dataset['sourceLine'] = '1';
      pre.setAttribute('aria-label', 'Front matter');
      pre.setAttribute('role', 'group');
      const code = document.createElement('code');
      code.className = 'language-yaml';
      code.textContent = yaml;
      pre.append(code);
      document.body.prepend(pre);
    }
    const codeBlocks = [...document.querySelectorAll<HTMLPreElement>('pre.code-block')];
    codeBlocks.forEach((pre) => {
      pre.setAttribute('tabindex', '0');
    });
    const diagrams = codeBlocks
      .map((pre) => ({ pre, code: pre.querySelector('code.language-mermaid') }))
      .filter((item): item is { pre: HTMLPreElement; code: HTMLElement } => item.code !== null);

    const highlightable = codeBlocks.filter(
      (pre) => pre.querySelector('code:not(.language-mermaid)') !== null,
    );
    if (highlightable.length) {
      const hljs = (await import('highlight.js/lib/common')).default;
      for (const pre of highlightable) {
        const code = pre.querySelector<HTMLElement>('code:not(.language-mermaid)');
        if (code) hljs.highlightElement(code);
      }
    }

    if (diagrams.length) {
      const mermaid = await import('mermaid');
      mermaid.default.initialize({
        theme: resolveTheme(this.theme()).dark ? 'dark' : 'default',
        securityLevel: 'strict',
        startOnLoad: false,
        suppressErrorRendering: true,
        htmlLabels: false,
        secure: [
          'securityLevel',
          'secure',
          'startOnLoad',
          'maxTextSize',
          'maxEdges',
          'suppressErrorRendering',
          'htmlLabels',
          'themeCSS',
          'fontFamily',
          'altFontFamily',
        ],
      });
      await Promise.all(
        diagrams.map(async ({ pre, code }) => {
          try {
            const { svg } = await mermaid.default.render(
              `noteeditor-diagram-${String(this.nextDiagramId++)}`,
              code.textContent,
            );
            const figure = document.createElement('figure');
            figure.className = 'mermaid-diagram';
            figure.dataset['sourceLine'] = pre.dataset['sourceLine'] ?? '';
            figure.setAttribute('role', 'img');
            figure.setAttribute('aria-label', 'Mermaid diagram');
            figure.innerHTML = svg;
            const details = document.createElement('details');
            const summary = document.createElement('summary');
            const source = document.createElement('pre');
            const sourceCode = document.createElement('code');
            summary.textContent = 'Diagram source';
            sourceCode.textContent = code.textContent;
            source.append(sourceCode);
            details.append(summary, source);
            pre.replaceWith(figure, details);
          } catch (renderError) {
            console.error(renderError);
            const error = document.createElement('p');
            error.className = 'mermaid-error';
            error.setAttribute('role', 'status');
            error.textContent = 'Could not render Mermaid diagram.';
            pre.after(error);
          }
        }),
      );
    }

    return document.body.innerHTML;
  }
}
