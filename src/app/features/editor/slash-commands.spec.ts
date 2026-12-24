import { EditorState } from '@codemirror/state';
import { CompletionContext } from '@codemirror/autocomplete';
import { markdown } from '@codemirror/lang-markdown';
import { slashCompletion } from './slash-commands';

function options(text: string) {
  const state = EditorState.create({ doc: text, extensions: [markdown()] });
  return slashCompletion(new CompletionContext(state, state.doc.length, false));
}

describe('slash commands', () => {
  it('searches names, synonyms and aliases', () => {
    expect(options('/head')?.options.map((item) => item.label)).toContain('Heading 2');
    expect(options('/todo')?.options.map((item) => item.label)).toContain('Task List');
    expect(options('/yaml')?.options.map((item) => item.label)).toContain('Front Matter');
  });
  it('ignores paths, ordinary text and fenced code', () => {
    expect(options('path/to')).toBeNull();
    expect(options('hello /')).toBeNull();
    expect(options('```js\n/')).toBeNull();
  });
  it('hides front matter when already present', () => {
    expect(options('---\ntitle: test\n---\n/')?.options.map((item) => item.label)).not.toContain(
      'Front Matter',
    );
  });
});

it('reports matching label ranges and leaves alias-only matches unhighlighted', () => {
  const result = options('/head');
  const heading = result?.options.find((item) => item.label === 'Heading 2');
  expect(heading && result?.getMatch?.(heading)).toEqual([0, 4]);
  const alias = options('/yaml');
  const front = alias?.options.find((item) => item.label === 'Front Matter');
  expect(front && alias?.getMatch?.(front)).toEqual([]);
});
