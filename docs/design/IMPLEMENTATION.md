# Switching Noteeditor to Notebooks

Use [the studio](index.html) as the visual reference. The steps below describe proposed changes to the Angular and Electron app. Record the current Git commit before starting. Replace the layout in place through small, reviewable changes. Maintain a single interface throughout the migration.

## 1. Capture the baseline

- [ ] Follow the [Electron regression plan](REGRESSION.md) before the first UI change. Run the entire end-to-end suite against the starting commit. Inventory past bug fixes and write missing regression tests before replacing the affected controls.
- [ ] Start with a disposable library. Cover opening a note, editing Markdown with YAML, saving, canceling, reopening, switching projects, and recovering an unsaved draft. Capture both themes at 1500 × 944 and the minimum supported window size.
- [ ] Record the selected theme, editor and preview fonts, and pane preferences. Add regression tests before changing each surface. Check which existing feature PRs have merged before reimplementing controls.
- [ ] Keep the current note service, project IDs, revision checks and SQLite schema. This redesign requires no note conversion.

## 2. Establish the theme contract

- [ ] Map [tokens.css](tokens.css) into [the app themes](../../src/app/themes/) and [Tailwind aliases](../../src/styles.css). Retain the stored light and dark IDs. Keep code highlighting synchronized through [themes.ts](../../src/app/themes/themes.ts). Preserve explicit user font choices.
- [ ] Set up shared button, icon, input, focus, menu and dialog styles. Compare the three design system boards in both themes. Keep the studio's fixed canvas and sample data out of the app.

| Studio                          | Existing app role                    |
| ------------------------------- | ------------------------------------ |
| `--bg`, `--side`, `--raised`    | `--canvas`, `--sidebar`, `--surface` |
| `--fg`, `--dim`, `--inverse`    | `--ink`, `--muted`, `--on-accent`    |
| `--line`, `--accent`, `--error` | `--line`, `--accent`, `--danger`     |

Add roles for the note list, secondary text and warning color. Keep link and syntax colors independently adjustable. Verify normal text contrast of at least 4.5:1.

## 3. Support user styles before replacing the layout

- [ ] Add **Settings → Custom CSS** to the [settings dialog](../../src/app/features/layout/dialog/settings-dialog/). Provide a labeled editor, native CSS file picker, Apply, Cancel, Disable and Save CSS. Show read and write errors beside the editor. Keep the last working stylesheet if applying fails.
- [ ] Expose stable workspace hooks such as `.preview`, `.source` and `.notes`. Keep them independent of generated Angular attributes, Tailwind utilities and CodeMirror internals. Apply rules after the built-in theme. Test this example in both themes.

```css
.preview h1 {
  color: var(--accent);
}

.preview article {
  line-height: 1.8;
}
```

- [ ] Use a parsed, scoped stylesheet for the workspace. Exclude settings and recovery controls. Reject imports, external resources and unsupported rule types. Enforce resource restrictions in Electron as well. Never load CSS embedded in a note automatically.
- [ ] Store the approved CSS text and enabled flag per device, separately from theme tokens and note data. Use narrow preload methods for reading and saving a user-selected file. Only persist on Apply. Cancel discards the draft, Disable preserves the text, and Save CSS exports a copy.
- [ ] Test restart, theme changes, an unreadable file and a rule that hides the entire workspace. Provide a native **Disable Custom CSS** command that works even when the workspace is hidden. Verify recovery without deleting settings.

## 4. Migrate the workspace

- [ ] In [app.html](../../src/app/app.html), separate project folders and tags from the note list. Wire each panel to its own toggle and keyboard-resizable divider. Clamp saved widths on smaller windows. Keep the selected note stable when panels collapse.
- [ ] Keep one active note. Connect editor, split and preview modes to the same document. Place preview zoom and reset on the right beside the theme control. Verify that zoom leaves source text unchanged.
- [ ] Trigger formatting from a nonempty CodeMirror selection. Preserve the selection while the popup has focus, apply one undoable transaction, and dismiss on Escape. Verify keyboard access, IME input, YAML folding and scroll position.
- [ ] Connect global search and the `>` command list to the existing note and action handlers. Respect project scope, handle no matches, and test arrow keys, Enter, Escape and focus restoration.

## 5. Finish file actions and feedback

- [ ] Reuse [native Markdown import](../../electron/main/markdown-import.js) for the picker pattern. Use Electron's window-owned Open dialog for attachments and CSS, and Save dialog for exporting copies. Keep library Create and Move in virtual folders. Normal Save updates SQLite.
- [ ] Connect note menus, templates, history and tag actions only when their backing operations exist. Check empty projects, canceled operations and stale revisions. Preserve edits on every failed save.
- [ ] Use translucent red or yellow notifications with solid leading borders, text labels and dismiss buttons. Announce errors and warnings appropriately. Respect reduced motion.

## 6. Verify the replacement and rollback

- [ ] Run affected unit tests, the **full Electron suite** and axe checks with default styling. Repeat theme, persistence and recovery flows with custom CSS enabled. Review screenshots against the [screen registry](screens.js) in both themes. Check narrow windows, keyboard-only navigation, high zoom and visible focus.
- [ ] Upgrade a copy of an existing profile. Confirm note content, attachments, preferences and revisions survive. Test rollback on a separate branch by reverting the migration commits with Git. Reopen the same notes and compare the saved Markdown.
- [ ] Attach the [before and after results](REGRESSION.md#release-checklist) to the redesign PR. Ship Notebooks as the only layout once the checks pass. Document the supported CSS selectors with examples and explain how to recover using **Disable Custom CSS**.
