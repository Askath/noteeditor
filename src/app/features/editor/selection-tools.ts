import { StateEffect, StateField } from '@codemirror/state';
import { EditorView, keymap, showTooltip, type Tooltip } from '@codemirror/view';
import { foldService } from '@codemirror/language';

const formatModifier = window.electronAPI?.isMac ? 'Meta' : 'Alt';
const actions = [
  ['Bold', 'bold', '**'],
  ['Italic', 'italic', '*'],
  ['Link', 'link-2', '['],
  ['Inline code', 'code', '`'],
  ['Strikethrough', 'strikethrough', '~~'],
  ['Quote', 'quote', '> '],
] as const;

const dismiss = StateEffect.define();
const openTools = StateEffect.define();
function format(view: EditorView, marker: string) {
  const { state } = view;
  const { from, to, empty } = state.selection.main;
  if (!state.facet(EditorView.editable) || view.composing || state.selection.ranges.length !== 1)
    return false;
  if (empty && !state.field(tools)?.keyboard) return false;
  const selected = state.sliceDoc(from, to);
  const link = marker === '[';
  const quote = marker === '> ';
  const start = quote ? state.doc.lineAt(from).from : from;
  const insert = quote
    ? state.sliceDoc(start, to).replace(/^/gm, marker)
    : marker + selected + (link ? '](https://)' : marker);
  const end = start + insert.length;
  view.dispatch({
    changes: { from: start, to, insert },
    selection:
      empty && !quote
        ? { anchor: from + marker.length }
        : link
          ? { anchor: end - 9, head: end - 1 }
          : { anchor: end },
    effects: dismiss.of(null),
    userEvent: 'input.format',
    scrollIntoView: true,
  });
  view.focus();
  return true;
}

function toolbar(view: EditorView) {
  const dom = document.createElement('div');
  dom.className = 'selection-tools';
  dom.setAttribute('role', 'toolbar');
  dom.setAttribute('aria-label', 'Format selection');
  const modifier = formatModifier === 'Meta' ? '⌘' : 'Alt+';
  for (const [index, [name, icon, marker]] of actions.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', name);
    const digit = String(index + 1);
    const shortcut = modifier + digit;
    button.setAttribute('aria-keyshortcuts', formatModifier + '+' + digit);
    button.title = name + ' · ' + shortcut;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const use = document.createElementNS(svg.namespaceURI, 'use');
    use.setAttribute('href', '#nb-' + icon);
    svg.classList.add('nb');
    svg.append(use);
    const hint = document.createElement('small');
    hint.textContent = shortcut;
    button.append(svg, hint);
    button.onmousedown = (event) => {
      event.preventDefault();
    };
    button.onclick = () => {
      format(view, marker);
    };
    dom.append(button);
  }
  dom.onkeydown = (event) => {
    if (event.key === 'Escape') {
      view.dispatch({ effects: dismiss.of(null) });
      view.focus();
    }
  };
  return { dom };
}

const tools = StateField.define<(Tooltip & { keyboard: boolean }) | null>({
  create: () => null,
  update(previous, tr) {
    if (tr.effects.some((e) => e.is(dismiss))) return null;
    const keyboard = tr.effects.some((effect) => effect.is(openTools));
    if (!keyboard && !tr.selection && !tr.docChanged) return previous;
    const { main, ranges } = tr.state.selection;
    if ((!keyboard && main.empty) || ranges.length !== 1 || !tr.state.facet(EditorView.editable))
      return null;
    return { keyboard, pos: main.from, end: main.to, above: true, create: toolbar };
  },
  provide: (field) => showTooltip.from(field),
});

export const selectionTools = [
  tools,
  keymap.of([
    {
      key: 'Mod-Shift-f',
      run(view) {
        if (
          view.composing ||
          !view.state.facet(EditorView.editable) ||
          view.state.selection.ranges.length !== 1
        )
          return false;
        view.dispatch({ effects: openTools.of(null), scrollIntoView: true });
        return true;
      },
    },
    ...actions.flatMap(([, , marker], index) => {
      const digit = String(index + 1);
      return [
        { key: formatModifier + '-' + digit, run: (view: EditorView) => format(view, marker) },
        // A normal selection must still be replaceable by typing a digit.
        {
          key: digit,
          run: (view: EditorView) =>
            view.state.field(tools)?.keyboard === true && format(view, marker),
        },
      ];
    }),
    {
      key: 'Escape',
      run(view) {
        if (!view.state.field(tools)) return false;
        view.dispatch({ effects: dismiss.of(null) });
        return true;
      },
    },
  ]),
  foldService.of(({ doc }, from, end) => {
    if (from !== 0 || doc.line(1).text.trim() !== '---') return null;
    for (let i = 2; i <= doc.lines; i++) {
      const line = doc.line(i);
      if (line.text.trim() === '---') return { from: end, to: line.to };
    }
    return null;
  }),
];
