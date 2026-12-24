import type { EditorPreferences } from '../../../../notes.types';

export const editorFonts = [
  { id: 'default', label: 'Default', family: 'monospace' },
  { id: 'menlo', label: 'Menlo', family: 'Menlo, Monaco, monospace' },
  { id: 'consolas', label: 'Consolas', family: 'Consolas, "Liberation Mono", monospace' },
  { id: 'courier-new', label: 'Courier New', family: '"Courier New", Courier, monospace' },
] satisfies { id: EditorPreferences['fontFamily']; label: string; family: string }[];

export const defaultEditorPreferences: EditorPreferences = {
  fontFamily: 'default',
  fontSize: 14,
  theme: 'dark',
};
