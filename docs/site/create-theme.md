# Create your own theme

Start with **Notebooks Light** or **Notebooks Dark** and add a stylesheet in **Settings → Custom CSS**. Your changes apply across projects on this device. The theme picker still shows the two built-in choices, so keep each design you make as a separate `.css` file.

This example, **Evergreen**, gives the selected note, the current line and the preview headings a shared green accent. It changes shades when you switch between light and dark mode.

![Evergreen in light mode with dark green headings and a pale highlight on the active line](/assets/guide/evergreen-light.png)

## Try Evergreen

1. Open a saved note in **Side-by-side** view. Include a heading such as `# Saturday photo walk` and a subheading such as `## Route`.
2. Press **⌘,** and choose **Custom CSS**. If you already have styles, use **Save a copy** to back them up before replacing them.
3. <a href="/assets/guide/evergreen.css" download="evergreen.css">Download Evergreen</a> and choose **Load CSS** to open the file, or paste the rules below into the stylesheet editor.
4. Check **Enable workspace styles** and select **Save**. Use the sun or moon in the toolbar to try both modes.

```css
.sidebar,
.notes,
.preview,
.source {
  --accent: light-dark(#08624f, #76dfb9);
  --wash: color-mix(in srgb, var(--accent) 12%, transparent);
}

.preview h1,
.preview h2 {
  color: var(--accent);
  font-family: Georgia, serif;
}

.preview {
  line-height: 1.9;
}

.source .cm-activeLine {
  background-color: var(--wash);
}
```

![Evergreen in dark mode with mint headings, a tinted note selection and a matching editor highlight](/assets/guide/evergreen-dark.png)

## Make it yours

Change one detail at a time and select **Save** after each edit.

- **Pick a color pair.** In `light-dark()`, the first color is for light mode and the second is for dark mode. For a blue theme, replace the green pair with `light-dark(#2255a4, #91c5ff)`. The headings and selected note both use `--accent`, so one edit changes both.
- **Adjust the highlight.** The `--wash` rule mixes 12% of the accent with transparency. Try `8%` for a subtler tint or `18%` for a stronger one. Check that you can still read the selected note and the current line.
- **Choose a typeface.** Replace `Georgia, serif` with `system-ui, sans-serif` for simpler headings. The `.preview` rules leave the Markdown editor’s font alone.
- **Adjust line spacing.** Change `line-height` from `1.9` to `1.6` for tighter paragraphs. Check a long note in **Preview only** as well as **Side-by-side**.

For a smaller change, keep just the rules you want. If you remove the first block, the remaining rules inherit the built-in accent and highlight colors. See [Custom CSS](custom-css.md) for more selectors and file restrictions.

## Save, share or undo

Use **Save a copy** to export your finished stylesheet, for example as `ocean.css`. To switch designs later or use it on another device, open **Custom CSS**, choose **Load CSS**, select the file and click **Save**.

If a change makes the app hard to use, choose **View → Disable Custom CSS** from the application menu. You can reopen the stylesheet and correct it while the built-in appearance is active.
