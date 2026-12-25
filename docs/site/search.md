# Tags and search

Press **⌘O** to search saved notes across all folders in the current project. Type a few letters from the title or a word from the note. Use **↑** and **↓** to select a result, **Return** to open it or **Esc** to cancel.

## Tag a note

Put this YAML block at the very top of your note, above the first heading. If a block already exists, edit its tags instead of adding another block.

```markdown
---
tags: [travel, photography]
---

# Photo walk

Bring a spare battery.
```

Press **⌘S**. The tags appear in the note header and the explorer.

## Narrow the results

| Query             | What to look for                |
| ----------------- | ------------------------------- |
| `walk`            | A title such as Photo walk      |
| `battery`         | A word in the saved body        |
| `#travel`         | Notes with the travel tag       |
| `#travel battery` | A matching note within that tag |

Body search skips the YAML block. If a result is missing, save the note and check the [active project](projects.md).

To search inside the open note, press **⌘F** in the editor.
