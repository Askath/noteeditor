# Notebooks regression plan

Run these checks against the Electron app. The design studio uses sample data and cannot verify persistence, keyboard focus or native integration.

## Establish a baseline

At [4505af6](https://github.com/Askath/noteeditor/commit/4505af65554cd6bcc6728c368318079dda82ad15), Playwright discovers 54 tests in 16 files. Refresh the inventory on the actual starting commit, including fixes merged since this reference. Keep the list of test names so a missing case is visible even if the total increases.

From the repository root, use a fresh checkout with dependencies installed and a graphical session. Use the same platform, Electron version and display settings for both runs.

```sh
git rev-parse HEAD
pnpm exec playwright test --list
pnpm build
pnpm exec playwright test --workers=1 --retries=0 --timeout=90000 --trace=retain-on-failure
```

Use Playwright’s `ControlOrMeta` for standard shortcuts so macOS sends Command and Linux sends Control. Save the output and failure artifacts before the next run. Use [the fixtures](../../e2e/fixtures.ts) for disposable profiles. Never run reset or failure injection against a personal library. Keep the same temporary profile across restarts within a test.

Before each component change, run the affected tests first. For example, run `pnpm exec playwright test e2e/notes/open --workers=1 --retries=0` after building the baseline. Add missing cases while the old behavior is observable. Rebuild and rerun those tests after the change. Run the entire suite before merging the redesign. Repeat on macOS for native menus, shortcuts, title bar and file dialogs.

## Protect existing behavior

Each row names the existing suites under [e2e](../../e2e/). Keep the assertions that establish the outcome. When a control moves, update its locator in [the page objects](../../e2e/pages/) or the relevant spec. Explain any intentional behavior change in the PR and link its replacement test.

| Suites                                                    | What to exercise and verify                                                                                                                                                                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `notes/open`                                              | Delay body results, press Down before results arrive, then press Up and Down once they appear. Focus stays in search, the active option stays visible and Enter opens the selected note. Cross a virtual page with long labels. Check exact tags and body prefixes. |
| `notes/create`, `notes/save`                              | Exercise first save, repeat save, cancel and failed writes. Type during a delayed save and immediately request a new note. The latest text stays dirty. Save again, reopen and compare the exact Markdown.                                                          |
| `notes/open`, `notes/projects`                            | Try Cancel, Discard and Save before switching. Fail an open and confirm the draft remains editable. Verify reset confirmation and restoration of the last project and note after restart.                                                                           |
| `notes/import`, `notes/links`                             | Queue two imports, cancel the first and finish the second exactly once in the chosen project. Verify subsequent import defaults. Check external URLs reach the browser without navigating Electron.                                                                 |
| `notes/explorer`                                          | Filter tags inside collapsed folders and clear the filter. Check recent ordering, matching tag colors, nested folders and persisted sort. Move a dirty note by drag, context menu and File menu with the explorer hidden. Verify its content and destination.       |
| `editor/focus`, `notes/autocomplete`                      | Click into the editor and type. Check empty-line hints, command filtering, keyboard and mouse insertion, dismissal and focus. Ensure global commands do not steal editor keystrokes.                                                                                |
| `notes/preview`                                           | Check YAML, Mermaid, code blocks, view shortcuts from both panes, two-way scrolling by Markdown block and an empty preview after New. Keep toolbar targets consistently sized and spaced.                                                                           |
| `layout/sidebar`, `layout/footer`, `layout/button-cursor` | Toggle panels independently with keyboard and mouse. Check expanded state, title overlap during animation, hover, persistent borders, focus rings, and pointer cursors only on enabled controls.                                                                    |
| `layout/settings`, `layout/dialog`, `layout/window`       | Change fonts and themes without losing the draft or undo history. Restart to check preferences and window size. Resize each dialog in both directions. Tab through visible actions and cancel by keyboard.                                                          |

### Small fixes to verify explicitly

- [#35](https://github.com/Askath/noteeditor/pull/35) and [#36](https://github.com/Askath/noteeditor/pull/36) cover toolbar spacing and explorer borders. If the toggle moves out of the footer, test its new location, accessible name, border and keyboard focus. Replace the old footer color and height assertions with the approved design values.
- [#37](https://github.com/Askath/noteeditor/pull/37), [#39](https://github.com/Askath/noteeditor/pull/39), [#40](https://github.com/Askath/noteeditor/pull/40) and [#41](https://github.com/Askath/noteeditor/pull/41) cover sidebar, cursor, clear-filter and Settings states. Compare rest, hover, selection and keyboard focus in both themes. A hover must never obscure focus.
- [#38](https://github.com/Askath/noteeditor/pull/38) covers dialog resizing. At 800 × 600, shrink Settings, Open and Save. Check actions remain reachable and focus stays inside the dialog.
- [#43](https://github.com/Askath/noteeditor/pull/43) covers arrow navigation during asynchronous searches. Control the response order in the test. Assert the selected note ID, visible highlight and `aria-activedescendant` agree before and after results arrive.

## Add coverage as Notebooks lands

- [ ] Collapse and resize each pane at 800 × 600 and 1500 × 944. Preserve the active note, selection and unsaved content. Zoom and reset the preview without changing editor text size. Verify reduced motion.
- [ ] Format a selection using keyboard and mouse. Test Escape, undo in one step, IME composition and YAML folding. Save, reopen and compare the source including whitespace.
- [ ] Switch between search and commands with an outstanding query. Ensure a late response cannot replace commands. Check no results, project boundaries, Enter once and Escape restoring focus.
- [ ] Cancel each native file operation, simulate failed writes and stale revisions, and retry. Verify the draft survives, warnings and errors are independently dismissible, and a successful retry persists exactly once.
- [ ] Apply user CSS, switch themes, restart, and disable it from the native menu with the workspace hidden. Verify access returns, the CSS remains editable and notes stay unchanged.

## Release checklist

Report each build separately. Include the first failure even when a focused rerun passes. For timing-sensitive cases such as sidebar transitions, repeat the scenario under load and check intermediate positions as well as the final frame.

| Build       | Commit and platform | Passed / total | Failed, skipped or flaky | Evidence and follow-up |
| ----------- | ------------------- | -------------- | ------------------------ | ---------------------- |
| Current app |                     |                |                          |                        |
| Notebooks   |                     |                |                          |                        |

- [ ] Record both commit IDs, OS, test inventory, first-run passed, failed, skipped and flaky cases. Map every removed or renamed test to equivalent coverage. Investigate every difference, including failures that pass on retry.
- [ ] For each new failure, save a trace and minimal reproduction. Run the same case on the baseline. Fix regressions and keep the reproducer as a permanent test. Record pre-existing failures separately with their impact.
- [ ] Run the full suite with default styling. Run the appearance, persistence and recovery flows with custom CSS enabled. Use [axe](../../e2e/utils/accessibility.ts) and keyboard checks in both themes. Attach before and after screenshots for changed states.
- [ ] Block release for lost coverage, unexplained failures, or regressions in saved data, interaction or accessibility. Confirm the rollback exercise in the [implementation guide](IMPLEMENTATION.md).
