# Markdown basics

Markdown keeps formatting in the text you save. Press **⌘P** to see how each edit looks alongside the source.

## Insert a block

At the start of an empty line, type `/` and part of a command name. Use the arrow keys to select a suggestion and press **Return** to insert it. Press **Esc** to keep typing without selecting a command.

## Format a note

| Type this                    | Result          |
| ---------------------------- | --------------- |
| `## Route`                   | Section heading |
| `**West gate**`              | Bold text       |
| `*optional*`                 | Italic text     |
| `- Tripod`                   | Bullet          |
| `- [ ] Pack a lens`          | Open task       |
| `- [x] Charge battery`       | Completed task  |
| `[Map](https://example.com)` | Link            |
| `> Meet at eight.`           | Quotation       |

## Include code

Put three backticks on a line before and after the code. Add the language after the opening backticks for syntax highlighting.

````markdown
```js
const lenses = ['35mm', '85mm'];
```
````

Use the same fences to [draw a Mermaid diagram](preview.md).
