# Notebooks UI review

[PR #51](https://github.com/Askath/noteeditor/pull/51) · [original screenshot revision b8d2437](https://github.com/Askath/noteeditor/commit/b8d24370fe4c86ac2a15002e1d22b8ed5cf7ee00)

## Latest verification

All 11 outstanding findings and the tag color inconsistency were addressed in [the review fixes](https://github.com/Askath/noteeditor/commit/cbf084466766c87cef784d51ba1c501e03fdee02). The three accessibility fixes under finding 2 remain covered. [All 71 Electron scenarios passed](ELECTRON-RESULTS.md) on Linux with fresh profiles, one worker and no retries.

The [new tests](../../e2e/notebooks/review.spec.ts) exercise the production build. See updated screenshots of [the compact layout](review/updated-compact.png), [save conflict recovery](review/updated-conflict.png) and [an empty library](review/updated-empty.png). The other images in this folder are historical.

### Window restoration

The app previously reopened at 1360 × 860 after a resize to 900 × 650 in some runs. Five immediate restarts during this investigation succeeded before the change, so the exact cause remains unconfirmed.

[Window persistence](../../electron/main/window.js) now saves the normal bounds synchronously on close using an atomic file replacement in the Electron profile. The app validates saved coordinates and dimensions and fits the window to the available work area. Electron still manages display modes and can load its original saved bounds when the new snapshot is absent or invalid.

The [restart test](../../e2e/layout/window/window.spec.ts) confirmed the saved size on disk and after reopening in five consecutive targeted runs and again in the full suite. [Node tests](../../electron/main/window-bounds.test.cjs) cover invalid state, disconnected displays and negative monitor coordinates. Native multi-monitor and macOS behavior still need hardware verification.

Run `pnpm build`, `pnpm test:unit`, `pnpm test:main`, `pnpm test:storage` and `pnpm exec playwright test --workers=1 --retries=0` in a graphical session. The rerun used Xvfb at 1920 × 1080 on Linux. A temporary reporter captured errors per scenario.

## Resolved findings

These numbers refer to the [original UI review](https://github.com/Askath/noteeditor/blob/5d70bdedbff054ead0d1195cef4a395321d87ff0/docs/design/UI-ISSUES.md), separate from GitHub issue numbers.

| ID | Fix | Regression check |
| --- | --- | --- |
| 1 | User styles take precedence over built-in heading rules within the workspace. The article selector is `.preview`. | Set heading color and letter spacing, switch themes and reload. The [native recovery test](../../e2e/notebooks/notebooks.spec.ts) disables a stylesheet hiding the workspace. |
| 2 | Tags include counts in their accessible names. Resize handles belong to landmarks and the workspace has a top-level heading. | [Launch checks and axe](../../e2e/layout/sidebar/sidebar.spec.ts) |
| 3 | Separators expose measured widths and viewport-dependent maxima. | Compare both controls with panel geometry at 800 × 600 after End, Home, ArrowRight and double-click reset. |
| 4 | At 980 px or narrower, the sidebar collapses on resize and can be reopened. Widening restores the desktop preference. Settings remains visible and the project name has a tooltip. | Check default label fit, Settings and preserved panel width across resizes. |
| 5 | The list explains when the current note falls outside the active filter. | Save an unstarred note in Favorites, star it and check the active row and notice. |
| 6 | Recent uses one list ordered by update time. | [Save six notes](../../e2e/notes/explorer/explorer.spec.ts), check the latest five and open the first. |
| 7 | Hiding the sidebar keeps the selected scope. | Collapse an empty Favorites view and verify no root notes appear. |
| 8 | Tag navigation clears the previous folder destination. | Select Winter, filter by Ideas and create Spring at the project root. |
| 9 | Save a copy preserves both versions. Reopen saved version explicitly discards local edits. Cancel keeps the draft. | Create a conflicting revision through the note service, exercise both choices and Escape, and [simulate a failed copy](../../src/app/features/notes/note-session.spec.ts). |
| 10 | Ctrl/Cmd+S uses the workspace save path regardless of editor focus. | Save from Preview only and run the [existing editor save suite](../../e2e/notes/save/save.spec.ts). |
| 11 | Settings excludes its shortcut hint. Note titles name the buttons and metadata supplies their descriptions. | Check Settings by exact name and verify a single New note match. Run axe on the workspace. |
| 12 | Start writing and Import Markdown are available in an empty library. | [Create a project](../../e2e/notes/projects/projects.spec.ts), focus the editor and check the import confirmation using a controlled picker result. |
| Tags | Sidebar dots and pills use the same normalized tag name and theme color. | Compare computed colors in Electron and [change tag frequency](../../src/app/features/layout/sidebar/sidebar.spec.ts) to reorder rows. |

## Earlier exploratory checks

- In a separate run of the 36-section scrolling workflow, the editor and preview stayed within one section in both directions. Checked view switching, resizing to 960 × 680, inserting a heading, reaching the end and starting a fresh note. The original automated case stopped at axe before scrolling.

- Sorting by name survived restarting Electron. With reduced motion enabled, the panel transition duration was zero. Hiding and restoring both panels kept the current note open.
- Keyboard and pointer input changed the editor split. A second save updated the original note. File → Move worked with the explorer hidden.

- Quick Open returned the expected results for `#Markdown wri`, `#Ideas started` and `#Reference und`. Pressing Down during a body query selected the second result. Across 103 matching titles, 60 Down presses kept the highlighted row in view with a matching active descendant. Enter opened that exact title.
- Cancel preserved an unsaved draft before opening a note. Save and Discard reached the requested note. A delayed save while requesting New left newer edits visible and dirty. Canceling a project change kept the original project and draft. Discard opened the requested project.
- Canceling the first queued import opened the second and only the second was imported. A 24 px editor retained a 16 px preview, and Undo worked after the font change. Mermaid and fenced code rendered.
- Selected text accepted bold, italic, link, inline code, strikethrough and quote. Each reverted in one undo. Alt+1 applied bold and Escape dismissed the toolbar.
- CSS file import and native export round-tripped the exact text using a controlled destination. An import directive showed an error. Applying `main { visibility: hidden; }` hid the workspace. **View → Disable Custom CSS** restored it with its draft intact.
- A new note saved into the selected folder. Restart restored its title, favorite and pin, the light theme and a dragged 254 px sidebar. The Move dialog reported the right folder.
- Typing a note query and immediately switching to `> template` showed only the command. Template insertion undid in one step. Preview zoom showed 120%, rendered at 1.2 and reset to 100%.
- Folded YAML saved and reopened with all source lines intact. A tag reduced four notes to one and clearing it restored four. Dragging a dirty note into a folder kept its newer text and the next save succeeded.
- Simulated save failure produced an [alert](review/error.png), retained the source and restored focus after dismissal. Axe reported no violations on the tested Move, Commands, Custom CSS and small Settings dialogs.

## Verification limits

The review used Linux. The macOS window controls, native menu behavior after closing the final window, and Command and Option key handling still need a Mac. The native CSS export check supplied a destination through Electron's dialog API. It did not inspect the operating system picker visually. Attachment management, full template management and history remain concept screens.

## Build and static checks

- Production build passed. The initial bundle exceeded the 980 kB warning budget by 29.77 kB.
- All 17 storage and 4 Electron main-process tests passed.
- Angular unit tests passed 86 of 86. The app tests now check the macOS inset on the leftmost pane, the empty Library and the toolbar controls. Native macOS behavior remains unverified.
- Angular lint passed with zero errors and zero warnings. No rules were disabled.
