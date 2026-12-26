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

Press **⌘S**. The tags appear in the note header and the note list. Choose **travel** under **Tags** in the sidebar to see notes with that tag. Choose **All notes** to remove the filter.

In the note list, type part of a title in **Title or #tag**. Enter `walk #travel #photography` to find titles containing “walk” with both tags. Select **Clear** to remove the query.

## Narrow the results

| Query             | What to look for                |
| ----------------- | ------------------------------- |
| `walk`            | A title such as Photo walk      |
| `battery`         | A word in the saved body        |
| `#travel`         | Notes with the travel tag       |
| `#travel battery` | A matching note within that tag |

Body search skips the YAML block. If a result is missing, save the note and check the [active project](projects.md).

For a word inside the open note, press **⌘F** in the editor. To find an action such as switching themes, press **⌘K** to [run a command](commands.md).
