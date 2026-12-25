# Noteeditor Notebooks

Open [index.html](index.html) from a local checkout in a desktop browser. Keep the files together. No server, Figma account or network connection is required. GitHub’s file viewer displays the source.

This is a proposed interface. The fixtures are local, and no screen reads or writes your notes. Settings, rename, save, restore, import and move illustrate their respective states. Typing in a field does not persist data. Shortcuts shown inside the app are proposals.

| Dark                                 | Light                                  |
| ------------------------------------ | -------------------------------------- |
| ![Dark workspace](previews/dark.png) | ![Light workspace](previews/light.png) |

See [Switching Noteeditor to Notebooks](IMPLEMENTATION.md) for the implementation sequence, compatibility checks and rollback plan.

## Explore the screens

Use the screen selector or the left and right arrows to browse **37 views in two themes**. The frame represents a 1500 × 944 desktop. Switch themes on any view to compare the same state.

| Area          | Screens                                                                                                                 |
| ------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Workspace     | Split, both panels hidden, either panel alone, editor only, preview only, resized split, expanded YAML, selection popup |
| Navigation    | Projects, all notes, recent, favorites, tag filter, sorting, global search, commands, no matches                        |
| Note actions  | Create and move, new folder, note and folder menus, tags, attachments, version history, insert template                 |
| Settings      | Appearance, editor, custom CSS, keyboard shortcuts                                                                      |
| Feedback      | Empty project, save error with warning, conflicting changes                                                             |
| Design system | Color roles, type and layout, component examples                                                                        |

Try these interactions in the mockup.

- Drag a panel edge or the editor divider. The two buttons at the start of the toolbar toggle the folder and note panels independently.
- Switch views with the center controls. Zoom on the right affects only the preview. Click the percentage to reset.
- Press `/` to search. Type `> move` and press Enter to preview moving a note. Escape returns to the main workspace.
- Right-click a note or folder. Click the metadata fold. Selecting source text opens the example formatting state with a fixed sample selection.
- Use the top bar to open the design system and return to the workspace.

## Native file dialogs

Try **Empty project → Import Markdown** or **Attachments → Add attachment**. The system picker opens. Cancel keeps the current screen. Choosing a file returns to the example workspace without reading or uploading the file.

In Electron, use a window-owned `dialog.showOpenDialog` for files and directories and `dialog.showSaveDialog` for Save As or exporting a copy to disk. Suggest a filename and extension, preserve the draft on cancellation or failure, and restore focus to the initiating control. Keep filesystem access in the main process. Regular Save updates the existing note in SQLite. Create and Move use the project's virtual folders, which have no filesystem path.

## Try your own CSS

Choose **Custom CSS** from the screen selector or Settings. Edit the example or load a trusted local `.css` file. **Apply** previews it across both themes. **Disable** keeps the last applied text. **Cancel** discards edits. **Save CSS** exports the current draft as `user.css`. Reload the file next session to restore your work.

Use ordinary rules such as `.preview h1 { color: var(--accent); }`. The studio uses CSS `@scope` in modern browsers. It excludes the Custom CSS screen and system boards, so you can always return through the screen selector. At-rules are unsupported. Browsers may ignore invalid declarations. **Export CSS** in the token panel saves design tokens separately.

## Change the design without Figma

1. Click **Edit tokens** on any screen. A token is a named design value shared by multiple elements. Change **Accent** to see how selection, checkmarks, syntax and primary actions respond.
2. Switch themes. Adjust the second palette independently. Geometry, type sizes, motion and feedback colors are shared.
3. Review the contrast readout for body text, secondary text and primary buttons. Aim for at least 4.5:1 for normal text. Check focus, hover, translucent surfaces and tag text visually as well. This readout is a small sample, not a full accessibility audit.
4. Click **Export CSS** before closing the studio. The file includes both themes. The studio uses the native Save dialog where supported and a browser download elsewhere. Reload it using the file picker under **Edit tokens**. **Reset all** restores the checked-in defaults. In-browser changes are temporary.
5. To adopt a palette in this reference, replace [tokens.css](tokens.css) with the export, reopen the studio and review both themes. Keep the token change and refreshed preview images in one pull request. Custom sizes may require additional layout adjustments.

## Design conventions

- **Navigation.** The project picker scopes the library. Folders and tags filter a separate list of note excerpts. Pinning affects list order. Favorites are a separate filter. One note is active at a time.
- **Editing.** The library title is independent of the Markdown heading. Collapse front matter without altering its source. Use numbered formatting actions near selected text. Keep the preview free of overlaid controls.
- **Typography.** Inter for navigation and reading, JetBrains Mono for source. Use the same UI scale for list items and dialogs. Keep secondary labels subordinate to content.
- **Feedback.** Reserve the lavender accent for selection, focus and primary actions. Use translucent error and warning surfaces, solid leading edges, explicit labels and independent dismissal. Keep validation near its input.
- **Keyboard and motion.** Production dialogs should contain focus while open and restore it on dismissal. Search uses arrows and Enter. Support keyboard resizing and reduced motion. Verify these behaviors in Electron before shipping.

## Maintain the reference

| Source                                                   | Responsibility                                                       |
| -------------------------------------------------------- | -------------------------------------------------------------------- |
| [tokens.css](tokens.css)                                 | Theme and shared values. Keep names stable across themes.            |
| [workspace.css](workspace.css), [studio.css](studio.css) | Workspace layout, controls, dialogs and design tools                 |
| [components.js](components.js)                           | Shared navigation, toolbar, rows, tags, feedback and editor examples |
| [screens.js](screens.js), [sample.js](sample.js)         | Screen registry, dialogs and illustrative content                    |
| [studio.js](studio.js)                                   | Navigation, theme control, inspector, token import and export        |
| [render.mjs](render.mjs)                                 | Optional offline bundle, interaction checks and image export         |

Use the same component function in the workspace and reference pages. Add new examples to the screen registry. For an Angular implementation, map the roles to the existing theme variables first, then build shared controls and compare them against these states. The studio CSS is scoped to the mockups. It is not loaded by the application.

### Optional exports

With the repository dependencies installed, run from the repository root.

```sh
node docs/design/render.mjs --html-only
```

This writes a self-contained `docs/design/exports/Notebooks.html`. For screenshots, install the Playwright Chromium browser once with `pnpm exec playwright install chromium` or set `CHROMIUM_PATH` to an existing executable. Then run the following command.

```sh
node docs/design/render.mjs
```

The renderer checks search, command selection, CSS round-tripping, missing assets and panel overflow. It writes one PNG per screen to each theme folder in `exports/`. Generated exports are ignored by Git. The two main workspace previews in `previews/` are tracked for review.

### Publication and assets

The public docmd source is `docs/site/`. The spec source is `docs/spec/`. This sibling directory is outside both inputs. Only the guide output goes to GitHub Pages. Repository readers can still access these files.

Inter and JetBrains Mono are bundled as Latin variable WOFF2 files from Fontsource. The icon paths come from Lucide. License notices are included under [assets](assets/). The lake illustration is an original SVG for the sample note.
