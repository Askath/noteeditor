module.exports = [
  {
    id: 'sample-welcome',
    title: 'Welcome to Noteeditor',
    markdown: `---
tags: [Getting started, Ideas]
---

# Welcome to Noteeditor

Glad you’re here! What’s one thing you’d like to remember tomorrow?

## Make your first note

1. Click **New note** in the toolbar.
2. Write a sentence. Try putting **two stars** on each side of a word to make it bold.
3. Press **Cmd+P** to see your text and its preview side by side.
4. Press **Cmd+S**, give your note a title, and save it.

## Find your way back

Press **Cmd+O** and type part of your title. Press **Enter** to open the note.

You can also look up **How to use Noteeditor** for a hands-on example or **Keyboard shortcuts** for a quick reference.`,
  },
  {
    id: 'sample-shortcuts',
    title: 'Keyboard shortcuts',
    markdown: `---
tags: [Getting started, Reference]
---

# Keyboard shortcuts

On Mac, Cmd means Command (⌘). Click in the editor before trying these shortcuts.

## Notes and views

- **Cmd+O** opens the note picker for this project.
- **Cmd+S** saves the current note.
- **Cmd+P** shows the editor and preview side by side.
- **Cmd+E** switches between editor and preview. In split view, it returns to the editor.

In the picker, use **↑** and **↓** to select a note, **Enter** to open it, or **Esc** to cancel.

## Editing

- **Cmd+Z** — Undo
- **Cmd+Shift+Z** — Redo
- **Cmd+F** — Find text in this note
- **Cmd+G** or **Cmd+Shift+G** — Find the next or previous match
- **Cmd+D** — Select the next occurrence of the selected text
- **Option+↑** or **Option+↓** — Move the current line up or down
- **Esc** — Close search`,
  },
  {
    id: 'sample-guide',
    title: 'How to use Noteeditor',
    markdown: `---
tags: [Getting started, Markdown]
---

# How to use Noteeditor

## Turn a recipe into a shopping list

Click **New note** and copy the lines inside this block into the empty editor. Keep the first line at the very top.

\`\`\`markdown
---
tags: [Food, Weekend]
---

# Pancakes

- [x] Flour
- [ ] Eggs
- [ ] Milk

**Tip** Try adding blueberries.
\`\`\`

Press **Cmd+P**. Compare what you write on the left with the preview on the right. Change \`[ ]\` to \`[x]\` beside Eggs and watch the box fill in.

## Save and find it

Press **Cmd+S** and name the note **Saturday breakfast**. Press **Cmd+O** and search for \`#Food pancakes\`. The tag narrows the results to food notes, and the word finds the recipe even though it isn’t in the title.

## Organize your notes

Open the project explorer, create a folder called **Recipes**, and drag the note into it. You can still find it with the same search. Choose **File > New Project** when you want a separate collection.`,
  },
];
