# Custom CSS

Use a local stylesheet to change how your workspace looks. The rules apply across projects on this device and leave the Markdown in your notes unchanged.

## Try a heading style

1. Open a note with a heading such as `# Saturday photo walk`. Choose **Side-by-side** so you can see the preview.
2. Press **⌘,** and select **Custom CSS**.
3. Paste the following rule into the stylesheet editor.

```css
.preview h1 {
  color: var(--accent);
  letter-spacing: 0.02em;
}
```

4. Check **Enable workspace styles** and select **Save**. The first-level heading in the preview now uses the theme’s accent color.

![Custom CSS settings with the preview heading rule and workspace styles enabled](/assets/guide/custom-css.png)

Want a coordinated look across the sidebar, editor and preview? [Create your own theme](create-theme.md) with a downloadable example for light and dark mode.

## Choose what to style

| Selector              | What it targets                     |
| --------------------- | ----------------------------------- |
| `.preview`            | The rendered article itself         |
| `.preview h1`         | First-level headings in the preview |
| `.source .cm-content` | The text you edit                   |
| `.notes`              | The note list panel                 |
| `.note-entry`         | Each note in the list               |
| `.sidebar`            | The library sidebar                 |

Use **Load CSS** to read a trusted local `.css` file up to 100 KB. Choose **Save** to apply the rules. **Save a copy** exports the stylesheet to a file. Use plain CSS rules without imports, nesting, escapes or external resources.

## Recover from a broken style

If a rule hides the controls or makes text unreadable, choose **View → Disable Custom CSS** from the application menu. This works even when the workspace is hidden. Your saved stylesheet stays available for editing.

Reopen **Settings → Custom CSS**, correct the rule and enable workspace styles again. If you only need a different font size or theme, try [Editor settings](settings.md) first.
