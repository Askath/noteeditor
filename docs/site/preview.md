# Preview and diagrams

Choose **Split** in the toolbar or press **⌘P** in the editor. Scroll through a long note to keep the preview near the passage you’re editing.

Press **⌘E** once to leave split view for the editor. Press it again to read the preview on its own.

## Draw a flowchart

Copy the entire block, including the backticks, into your note. The word `mermaid` tells the preview to draw the diagram.

````markdown
```mermaid
flowchart LR
  A[Pack camera] --> B{Rain?}
  B -->|Yes| C[Visit greenhouse]
  B -->|No| D[Walk by the river]
```
````

The preview shows two routes from the rain decision. Change a destination inside square brackets to update its label.

If you see plain text, check that the opening and closing fences each sit on their own line.
