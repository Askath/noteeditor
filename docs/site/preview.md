# Preview and diagrams

Choose **Side-by-side** in the toolbar or press **⌘P** in the editor. Scroll through a long note to keep the preview near the passage you’re editing.

Press **⌘E** once to leave split view for the editor. Press it again to read the preview on its own.

## Change the preview size

Drag the divider between the source and preview to give one side more room. With the divider focused, use **←** or **→** to move it in five-percentage-point steps.

Use **−** and **+** at the right of the toolbar to zoom the preview from 50% to 200%. You can also hold **⌘** and scroll over the preview. Click the percentage to reset it to 100%. The editor keeps its [own font size](settings.md).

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
