# Keyboard shortcuts

On macOS, use `Cmd` for `Mod`; on Windows and Linux, use `Ctrl`.

## Noteeditor

| Shortcut | Action                                                            |
| -------- | ----------------------------------------------------------------- |
| `Mod+O`  | Find and open a saved note in the current project.                |
| `Mod+S`  | Save the current note.                                            |
| `Mod+E`  | Switch between editor and preview; split view switches to editor. |
| `Mod+P`  | Open side-by-side view.                                           |

Save works while the editor has focus. View shortcuts work while the editor has focus or in preview-only view, except when an interactive control has focus.

In the Open Note dialog, use Up and Down to select a result, Enter to open it, or Escape to close the dialog. You can also click a result.

There is no keyboard shortcut for creating a new note yet.

## Editor

CodeMirror's default shortcuts are also enabled while the editor has focus. Common shortcuts include:

| Shortcut                                                                   | Action                                        |
| -------------------------------------------------------------------------- | --------------------------------------------- |
| `Mod+Z`                                                                    | Undo.                                         |
| `Cmd+Shift+Z` (macOS), `Ctrl+Y` (Windows/Linux), or `Ctrl+Shift+Z` (Linux) | Redo.                                         |
| `Mod+F`                                                                    | Open search.                                  |
| `Mod+G` / `Mod+Shift+G`                                                    | Find next / previous.                         |
| `Mod+D`                                                                    | Select the next occurrence.                   |
| `Mod+Alt+G`                                                                | Go to a line.                                 |
| `Alt+Up` / `Alt+Down`                                                      | Move the current line up / down.              |
| `Mod+[` / `Mod+]`                                                          | Decrease / increase indentation.              |
| `Mod+Shift+K`                                                              | Delete the current line.                      |
| `Escape`                                                                   | Close search or simplify multiple selections. |

For the complete built-in bindings, see CodeMirror's [default commands](https://codemirror.net/6/docs/ref/#commands.defaultKeymap), [history](https://codemirror.net/6/docs/ref/#commands.historyKeymap), [search](https://codemirror.net/6/docs/ref/#search.searchKeymap), [folding](https://codemirror.net/6/docs/ref/#language.foldKeymap), [completion](https://codemirror.net/6/docs/ref/#autocomplete.completionKeymap), [bracket closing](https://codemirror.net/6/docs/ref/#autocomplete.closeBracketsKeymap), [lint](https://codemirror.net/6/docs/ref/#lint.lintKeymap), and [Markdown](https://codemirror.net/6/docs/ref/#lang-markdown.markdownKeymap) keymaps. Some actions depend on editor context or available diagnostics.
