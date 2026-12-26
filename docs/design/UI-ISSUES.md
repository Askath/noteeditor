# Notebooks UI review

[PR #51](https://github.com/Askath/noteeditor/pull/51) · [original screenshot revision b8d2437](https://github.com/Askath/noteeditor/commit/b8d24370fe4c86ac2a15002e1d22b8ed5cf7ee00)

Reviewed the production build on Linux in Electron with disposable profiles. Window sizes included 1360 × 860, 960 × 680 and 800 × 600 including the system menu. The [screenshots](review/) show the actual app. This log records findings for later repair. The screenshots predate the accessibility and window fixes.

## Results after accessibility and window fixes

[All 63 Electron scenarios passed](ELECTRON-RESULTS.md) on Linux with one worker, no retries and fresh profiles. The [previous run](https://github.com/Askath/noteeditor/blob/877146eb21f45a07eb62eeb12de3d77cd9490afb/docs/design/ELECTRON-RESULTS.md) passed 38 of 62. The new case verifies command filtering, keyboard and mouse activation, displayed bindings and Escape returning focus. Findings 1 and 3–12 below remain open. Passing the suite does not establish that these exploratory cases are fixed.

### Window restoration

The app previously reopened at 1360 × 860 after a resize to 900 × 650 in some runs. Five immediate restarts during this investigation succeeded before the change, so the exact cause remains unconfirmed.

[Window persistence](../../electron/main/window.js) now saves the normal bounds synchronously on close using an atomic file replacement in the Electron profile. The app validates saved coordinates and dimensions and fits the window to the available work area. Electron still manages display modes and can load its original saved bounds when the new snapshot is absent or invalid.

The [restart test](../../e2e/layout/window/window.spec.ts) confirmed the saved size on disk and after reopening in five consecutive targeted runs and again in the full suite. [Node tests](../../electron/main/window-bounds.test.cjs) cover invalid state, disconnected displays and negative monitor coordinates. Native multi-monitor and macOS behavior still need hardware verification.

Run `pnpm build`, `pnpm test:unit`, `pnpm test:main`, `pnpm test:storage` and `pnpm exec playwright test --workers=1 --retries=0` in a graphical session. The rerun used Xvfb at 1920 × 1080 on Linux. A temporary reporter captured errors per scenario.

## Reproduced issues

### 1. Custom CSS loses to built-in styles · high

Open a note containing `# Alpine`. In **Settings → Custom CSS**, enable and save the following rule.

```css
.preview h1 {
  letter-spacing: 6px;
  color: rgb(255, 0, 0);
}
```

The stylesheet is installed, but the heading stays off-white in dark mode with −1.28 px spacing. The same spacing persisted after restart. A separate `.preview { word-spacing: 9px; }` rule worked. Check selector specificity in [notebooks.css](../../src/notebooks.css) and the scope in [user-styles.ts](../../src/app/features/layout/user-styles.ts). The supplied heading example should visibly override the theme. The studio example `.preview article` also needs alignment with the app, where the article itself has class `preview`.

### 2. Workspace accessibility · fixed

- [Tag buttons](../../src/app/features/layout/sidebar/sidebar.html) use the visible tag name and count as their accessible name. The previous explicit name left out the count.
- [Workspace landmarks](../../src/app/app.html) contain the corresponding navigation resize controls. The Project explorer dialog remains accessible when the note list is collapsed.
- A visually hidden workspace H1 gives the app a top-level heading even without note content.

The [launch regression test](../../e2e/layout/sidebar/sidebar.spec.ts) checks these semantics and runs axe. The existing [axe helper](../../e2e/utils/accessibility.ts) continues to report violations as failures throughout the suite.

### 3. Resize handles announce impossible widths · medium

With both panels visible, shrink the window to 800 × 600. Focus each navigation separator and press End. The folders handle reported 310 px for a 176 px panel. The note list reported 370 px for a 199 px panel. [PaneHandle](../../src/app/features/layout/pane-handle.ts) tracks requested widths while CSS caps the result. Check Home, End, arrow keys, window resizing and double-click reset against the measured width.

### 4. Small windows and the project label · medium

- At minimum size with both panels visible, each split pane gets about 200 px. Short Markdown lines wrap to just a few words. Compare [both panels](review/small.png) and [collapsed panels](review/compact.png). Consider a responsive collapse that retains the user's preferred desktop widths.
- At that size, hide the sidebar. The toolbar also hides the Settings button. Ctrl+, still opens Settings, and reopening the sidebar restores the mouse path.
- Even at 1360 px wide, the default project name required 101 px and got 92 px. The [dark workspace](review/dark.png) shows it truncated. The tooltip only says “Open project”.

### 5. Filtered lists can lose the current note · medium

Star an existing note, open Favorites, create another note and save it without starring it. The editor displays the saved note but the list still shows only the first one. There is no active row. Indicate that the open note is outside the current filter or reveal it after saving.

### 6. Recent duplicates the list · low

Open Recent in a four-note library. The same four entries appear in the sidebar and the adjacent note list. Keep the filter and the five-note ordering while removing redundant navigation.

### 7. Collapsing navigation changes the filter · high

With zero favorites, select Favorites, then hide the sidebar while leaving the list open. The list switches from zero notes to all four root notes. The toolbar still reads “Favorites”. [ProjectExplorer](../../src/app/features/layout/project-explorer/project-explorer.ts) switches grouping based on sidebar visibility. Keep scope and folder selection independent of the panel layout.

### 8. Tag navigation retains a hidden folder destination · high

Select Winter, choose a tag in the sidebar, then press the plus beside Folders and create Spring. Spring was created as `Winter / Spring`. No selected folder was visible in the tag filter. Clear the old parent when filtering or show the destination in the creation dialog.

### 9. Save conflicts offer no recovery choices · medium

Save a note, write a newer revision through the note service, edit the original draft and press Save. The [conflict notification](review/conflict.png) preserves the draft but offers only dismissal. The design calls for an explicit choice between saving a copy and reopening the stored revision. Keep both versions recoverable.

### 10. Save shortcut depends on editor focus · medium

Type a new draft, switch to Preview only, focus the Markdown preview and press Ctrl+S on Linux. No Save dialog opens. The shortcut is advertised in Settings but registered on CodeMirror. Check other focus targets and route Save to the existing save path while avoiding double submission.

### 11. Accessible names collide with shortcuts and note text · medium

The visible shortcut hint becomes part of the sidebar Settings button name, so searching for an exact “Settings” button fails. Two starter note excerpts also contain “New note”, causing a partial-match locator to find three buttons. Separate shortcut hints and long note descriptions from the primary control names. The updated page object scopes New note to the editor toolbar and uses an exact match. The app names have not changed.

### 12. Empty library lacks the proposed starting actions · low

Create a project using the command list. It opens an untitled editor with “No notes here yet.” The mockup's dedicated Create and Import prompts are absent. New note remains in the toolbar and Import Markdown in the File menu.

## Visual consistency risk

Sidebar tag dots use row position in [notebooks.css](../../src/notebooks.css). [Tag pills](../../src/app/features/tags/tag-pill.ts) use the normalized tag name. Reordering tags can change a dot independently of the tag it represents. The Ideas pills matched across the note list and editor in each theme. Recheck the dots after changing tag frequency.

## Verified paths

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

- Production build passed. The initial bundle exceeded the 980 kB warning budget by 25.93 kB.
- All 17 storage and 4 Electron main-process tests passed.
- Angular unit tests passed 86 of 86. The app tests now check the macOS inset on the leftmost pane, the empty Library and the toolbar controls. Native macOS behavior remains unverified.
- The lint rerun reported the same 15 errors and one warning as the original review. See the table for the affected files under `src/app/`.

| File | Line numbers | Finding |
| --- | --- | --- |
| app.ts | 106 | Optional tag value used with + |
| features/editor/editor.ts | 149, 321 | Optional chaining and two mixed string/number expressions |
| features/editor/selection-tools.ts | 1, 14, 47, 56, 85 | Unused import, redundant generic, shortcut labels and void callback |
| features/layout/dialog/open-note-dialog/open-note-dialog.ts | 33 | Output named like a native event |
| features/layout/pane-handle.ts | 27, 39, 46 | Missing lifecycle interface warning, mixed operands and void callback |
| features/layout/sidebar/sidebar.ts and features/layout/toolbar/toolbar.ts | 25 and 15 | Search outputs named like a native event |
| features/layout/user-styles.ts | 36 | Void callback |
