import {
  type IconDefinition,
  faParagraph,
  faMinus,
  faSliders,
  faHeading,
  faListUl,
  faListOl,
  faListCheck,
  faQuoteLeft,
  faCode,
  faTable,
} from '@fortawesome/free-solid-svg-icons';
import {
  autocompletion,
  completionStatus,
  type Completion,
  type CompletionContext,
  type CompletionResult,
} from '@codemirror/autocomplete';
import { syntaxTree } from '@codemirror/language';
import {
  Decoration,
  EditorView,
  ViewPlugin,
  WidgetType,
  keymap,
  type DecorationSet,
} from '@codemirror/view';
import { acceptCompletion } from '@codemirror/autocomplete';

interface Command {
  label: string;
  section: string;
  keywords: string;
  insert: string;
  cursor: number;
  icon: IconDefinition;
}

const commands: Command[] = [
  {
    label: 'Paragraph',
    section: 'BASIC BLOCKS',
    keywords: 'text p',
    insert: '',
    cursor: 0,
    icon: faParagraph,
  },
  {
    label: 'Horizontal Line',
    section: 'BASIC BLOCKS',
    keywords: 'divider separator rule hr',
    insert: '---\n\n',
    cursor: 5,
    icon: faMinus,
  },
  {
    label: 'Front Matter',
    section: 'BASIC BLOCKS',
    keywords: 'frontmatter front yaml metadata',
    insert: '---\n\n---\n',
    cursor: 4,
    icon: faSliders,
  },
  ...Array.from({ length: 6 }, (_, index) => ({
    label: `Heading ${String(index + 1)}`,
    section: 'HEADINGS',
    keywords: `title h${String(index + 1)}`,
    insert: '#'.repeat(index + 1) + ' ',
    cursor: index + 2,
    icon: faHeading,
  })),
  {
    label: 'Bullet List',
    section: 'LISTS',
    keywords: 'bullet unordered ul list',
    insert: '- ',
    cursor: 2,
    icon: faListUl,
  },
  {
    label: 'Numbered List',
    section: 'LISTS',
    keywords: 'numbered ordered ol list',
    insert: '1. ',
    cursor: 3,
    icon: faListOl,
  },
  {
    label: 'Task List',
    section: 'LISTS',
    keywords: 'task checkbox check todo checklist list',
    insert: '- [ ] ',
    cursor: 6,
    icon: faListCheck,
  },
  {
    label: 'Blockquote',
    section: 'FORMATTING',
    keywords: 'quote citation',
    insert: '> ',
    cursor: 2,
    icon: faQuoteLeft,
  },
  {
    label: 'Code Block',
    section: 'FORMATTING',
    keywords: 'code snippet fence',
    insert: '```\n\n```',
    cursor: 4,
    icon: faCode,
  },
  {
    label: 'Table',
    section: 'FORMATTING',
    keywords: 'table grid tbl',
    insert: '| Header 1 | Header 2 |\n| --- | --- |\n|  |  |',
    cursor: 2,
    icon: faTable,
  },
];

function score(query: string, command: Command): number {
  if (!query) return 1;
  const words = [command.label.toLowerCase(), ...command.keywords.split(' ')];
  let total = 0;
  for (const part of query.split(/\s+/)) {
    let best = 0;
    for (const word of words) {
      if (word === part) best = Math.max(best, 100);
      else if (word.startsWith(part)) best = Math.max(best, 75);
      else if (word.includes(part)) best = Math.max(best, 50);
      else {
        let i = 0;
        for (const char of word) if (char === part[i]) i++;
        if (i === part.length) best = Math.max(best, 10);
      }
    }
    if (!best) return 0;
    total += best;
  }
  return total;
}

export function slashCompletion(context: CompletionContext): CompletionResult | null {
  const line = context.state.doc.lineAt(context.pos);
  const prefix = context.state.sliceDoc(line.from, context.pos);
  const match = /^\s*\/([\w ]*)$/.exec(prefix);
  if (!match) return null;
  let node = syntaxTree(context.state).resolveInner(Math.max(0, context.pos - 1), -1);
  do {
    if (/Code|FencedCode|InlineCode/.test(node.name)) return null;
    if (!node.parent) break;
    node = node.parent;
  } while (node.parent);
  const query = match[1].trim().toLowerCase();
  const existingFrontMatter = /^---\s*\n[\s\S]*?\n---(?:\s*\n|$)/.test(
    context.state.doc.toString(),
  );
  const found = commands
    .map((command) => ({ command, rank: score(query, command) }))
    .filter(
      ({ command, rank }) => rank > 0 && !(command.label === 'Front Matter' && existingFrontMatter),
    )
    .sort((a, b) => b.rank - a.rank);
  const options: Completion[] = found.map(({ command }) => ({
    label: command.label,
    section: {
      name: command.section,
      rank: ['BASIC BLOCKS', 'HEADINGS', 'LISTS', 'FORMATTING'].indexOf(command.section),
    },
    apply(view, _completion, from, to) {
      if (command.label === 'Front Matter' && from > 0) {
        view.dispatch({
          changes: [
            { from: 0, insert: command.insert },
            { from, to },
          ],
          selection: { anchor: command.cursor },
          userEvent: 'input.complete',
        });
      } else {
        view.dispatch({
          changes: { from, to, insert: command.insert },
          selection: { anchor: from + command.cursor },
          userEvent: 'input.complete',
        });
      }
      view.focus();
    },
  }));
  return {
    from: line.from + prefix.indexOf('/'),
    to: context.pos,
    options,
    filter: false,
    getMatch(completion) {
      const label = completion.label.toLowerCase();
      const positions: number[] = [];
      for (const part of query.split(/\s+/).filter(Boolean)) {
        const contiguous = label.indexOf(part);
        if (contiguous >= 0) {
          for (let i = contiguous; i < contiguous + part.length; i++) positions.push(i);
          continue;
        }
        let offset = 0;
        const fuzzy: number[] = [];
        for (const character of part) {
          const index = label.indexOf(character, offset);
          if (index < 0) {
            fuzzy.length = 0;
            break;
          }
          fuzzy.push(index);
          offset = index + 1;
        }
        positions.push(...fuzzy);
      }
      const unique = [...new Set(positions)].sort((a, b) => a - b);
      const ranges: number[] = [];
      for (const index of unique) {
        if (ranges.length && ranges[ranges.length - 1] === index)
          ranges[ranges.length - 1] = index + 1;
        else ranges.push(index, index + 1);
      }
      return ranges;
    },
  };
}

class SearchPlaceholder extends WidgetType {
  override toDOM(): HTMLElement {
    const span = document.createElement('span');
    span.className = 'cm-slash-placeholder';
    span.textContent = 'Search keyword...';
    span.setAttribute('aria-hidden', 'true');
    return span;
  }
}

const searchPlaceholder = ViewPlugin.fromClass(
  class {
    decorations: DecorationSet;
    constructor(view: EditorView) {
      this.decorations = this.build(view);
    }
    update(update: import('@codemirror/view').ViewUpdate): void {
      this.decorations = this.build(update.view);
    }
    build(view: EditorView): DecorationSet {
      const selection = view.state.selection.main;
      const line = view.state.doc.lineAt(selection.head);
      if (!selection.empty || selection.head !== line.to) return Decoration.none;
      if (!line.length) {
        const node = syntaxTree(view.state).resolveInner(line.from, -1);
        if (node.type.is('FencedCode') || node.type.is('CodeText')) return Decoration.none;
        return Decoration.set([
          Decoration.line({
            class: 'cm-insert-hint',
            attributes: { 'data-hint': 'Type / to insert…' },
          }).range(line.from),
        ]);
      }
      const prefix = line.text;
      if (!/^\s*\/$/.test(prefix) || completionStatus(view.state) !== 'active')
        return Decoration.none;
      return Decoration.set([
        Decoration.widget({ widget: new SearchPlaceholder(), side: 1 }).range(selection.head),
      ]);
    }
  },
  { decorations: (plugin) => plugin.decorations },
);

export const slashCommands = [
  autocompletion({
    override: [slashCompletion],
    activateOnTypingDelay: 0,
    selectOnOpen: true,
    icons: false,
    tooltipClass: () => 'slash-menu',
    addToOptions: [
      {
        position: 20,
        render: (completion) => {
          const command = commands.find(({ label }) => label === completion.label);
          if (!command) return null;
          const [width, height, , , path] = command.icon.icon;
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('viewBox', [0, 0, width, height].join(' '));
          svg.setAttribute('aria-hidden', 'true');
          svg.classList.add('slash-icon');
          const shape = document.createElementNS(svg.namespaceURI, 'path');
          shape.setAttribute('d', String(path));
          svg.append(shape);
          return svg;
        },
      },
    ],
  }),
  keymap.of([{ key: 'Tab', run: acceptCompletion }]),
  // Keep the scrollable list reachable while CodeMirror handles arrow keys in the editor.
  EditorView.updateListener.of(({ view, state }) => {
    if (completionStatus(state) !== 'active') return;
    const list = view.dom.querySelector<HTMLElement>('.slash-menu > ul');
    if (list && list.tabIndex < 0) list.tabIndex = 0;
  }),
  searchPlaceholder,
];
