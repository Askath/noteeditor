# Notebooks UI review

[PR #51](https://github.com/Askath/noteeditor/pull/51) · [app revision b8d2437](https://github.com/Askath/noteeditor/commit/b8d24370fe4c86ac2a15002e1d22b8ed5cf7ee00)

Reviewed the production build on Linux in Electron with disposable profiles. Window sizes included 1360 × 860, 960 × 680 and 800 × 600 including the system menu. The [screenshots](review/) show the actual app. This log records findings for later repair. No UI changes were made during verification.

## Interpreting the desktop suite

**8 passed and 54 failed** across 62 Electron scenarios in 13.5 minutes. Twelve stopped at the old Default project heading and ten stopped at an accessibility scan. The [scenario ledger](ELECTRON-RESULTS.md) links each case to its source and first failure. Treat the branch as **not ready to merge**. Keep the tests for data safety, focus, keyboard navigation and accessibility when updating the suite.

Run `pnpm build` then `pnpm exec playwright test --workers=1 --retries=0 --timeout=60000` in a graphical session. This review used an isolated output directory, a list reporter and a 7-second default action timeout in the temporary runner configuration. Electron actions sometimes took 30 seconds to time out.

### What blocked the tests

- The desktop now opens at 1360 × 860 with both panels visible. Several setup steps toggle them closed before looking for New folder or a note. Check the expanded state before toggling. The list heading now identifies the filter (All notes). Use the project control to check the active project.
- Update the expected location of the explorer toggle, the view control offset (12 px instead of 8 px), the 32 px panel toggles and the 1 px header rule. The Open note dialog now has a Commands control before Cancel in the tab order. Check that focus stays within the dialog.
- Address accessible names before updating Settings and New note locators (issue 11). Repeated axe failures reflect the same workspace problems (issue 2). In the Favorites scenario the functional steps finished before the scan failed.
- At desktop size the keyboard resize scenario compared 254.796875 CSS pixels against 255. Allow subpixel rounding. Preserve a strict check for the large differences at minimum size (issue 3).

A stopped test leaves later steps unverified. For example, the body search scenario stopped at the project heading. The separate search check below exercised the actual query and arrow navigation.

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

### 2. Accessibility errors in the workspace · high

Run axe on a blank document with the default library. The following findings recur across the suite.

- **Serious** — Four tag buttons include a visible count but omit it from the accessible name. Axe reports `label-content-name-mismatch`. Check [sidebar.html](../../src/app/features/layout/sidebar/sidebar.html). Make the count a separate description or include it in the name.
- **Moderate** — Both keyboard resize handles fall outside page landmarks (`region`). Check [app.html](../../src/app/app.html).
- **Moderate** — The initial workspace lacks a level-one heading (`page-has-heading-one`). Opening Markdown with its own H1 hides this issue. The workspace needs a heading independent of note content.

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

The visible shortcut hint becomes part of the sidebar Settings button name, so searching for an exact “Settings” button fails. Two starter note excerpts also contain “New note”, causing a partial-match locator to find three buttons. Separate shortcut hints and long note descriptions from the primary control names. Scope the New note page object to the editor toolbar and use an exact match.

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

- Production build passed. The initial bundle exceeded the 980 kB warning budget by 24.87 kB. The error threshold was unchanged.
- Storage and library-folder Node checks passed.
- Angular unit tests passed 83 of 86. All three failures are in [app.spec.ts](../../src/app/app.spec.ts). They expect the old macOS titlebar element, the sidebar toggle outside main and the explorer toggle in the footer. Verify draggable space on a Mac before replacing that assertion.
- Angular lint reported 15 errors and one warning. See the table for the affected files under `src/app/`.

| File | Line numbers | Finding |
| --- | --- | --- |
| app.ts | 106 | Optional tag value used with + |
| features/editor/editor.ts | 149, 321 | Optional chaining and two mixed string/number expressions |
| features/editor/selection-tools.ts | 1, 14, 47, 56, 85 | Unused import, redundant generic, shortcut labels and void callback |
| features/layout/dialog/open-note-dialog/open-note-dialog.ts | 33 | Output named like a native event |
| features/layout/pane-handle.ts | 27, 39, 46 | Missing lifecycle interface warning, mixed operands and void callback |
| features/layout/sidebar/sidebar.ts and features/layout/toolbar/toolbar.ts | 25 and 15 | Search outputs named like a native event |
| features/layout/user-styles.ts | 36 | Void callback |
