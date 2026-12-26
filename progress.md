# Notebooks redesign

Working branch `feat/notebooks-redesign` starts at `4505af6`. The six source PRs remain independent and open. Review [the studio](docs/design/README.md) and [the regression plan](docs/design/REGRESSION.md).

- [x] Stopped the pre-redesign rerun. Merged the six open PR heads locally and retained the in-progress portable Electron tests.
- [x] Replace the desktop layout and theme styles.
- [x] Connect navigation, editing, search, settings and custom CSS.
- [x] Build and open the integration PR.
- [x] After opening the PR, exercise the UI and document findings for later repair.

| PR | Included commit | Feature |
| --- | --- | --- |
| #45 | 57c9b10 | Library folder |
| #46 | 75d0851 | Preview zoom |
| #47 | ad04723 | Resizable split |
| #48 | 0591c19 | Notifications |
| #49 | decd247 | Explorer transitions |
| #50 | 3040462 | Notebooks studio |

## Workspace checkpoint

Added the two Notebooks palettes, local fonts and icons, folder filters, favorites, excerpts, zoom and pane controls, and live status information. Existing SQLite note content stays unchanged. New windows request 1360 × 860, with the original 800 × 600 minimum. Testing remains paused until the PR is open.

## Editing checkpoint

Global search accepts `>` for commands and Ctrl/Cmd+K opens commands directly. Added selection-only formatting with Alt+1 through Alt+6 and a front matter fold. The app still saves the Markdown source.

## Settings checkpoint

Custom CSS uses a local, device-specific stylesheet. Settings can load and export a CSS file, and View → Disable Custom CSS is available outside the workspace. The editor keeps user font choices and theme IDs. The new settings panel lists shortcuts alongside appearance controls.

## Production build

The production build passed with a 24.87 kB initial bundle warning above the 980 kB warning threshold. Added navigation pane resize handles, pinning, first-save placement for a selected folder and five focused Electron scenarios. Verification resumes after opening the PR. This is an integration candidate. Attachments, version history and a full template manager remain design concepts.

## PR #51 review

[PR #51](https://github.com/Askath/noteeditor/pull/51) is open. Captured the actual Electron app with a disposable profile in [review](docs/design/review/). The 62-scenario desktop run is in progress. Early findings include cramped split panes at minimum width and tests that assume the previous default panel state. Leave app changes frozen during the review.

## Exploratory review

The [issue log](docs/design/UI-ISSUES.md) now records accessibility, CSS precedence, narrow windows, filtered lists, nested folder creation and conflict handling. Verified all six formatting actions and undo, folded Markdown persistence, drag-and-drop, CSS recovery and restart behavior. The full automated run is still in progress.

## Follow-up verification

Confirmed virtual navigation across 103 titles, queued import cancellation, the three draft-switch outcomes, project changes, preview rendering, and editing during a delayed save. Added the preview-only Save shortcut, accessible names, empty-project gaps, unit failures and lint diagnostics to the review. The suite is continuing through the remaining workflows.

## Initial review before test updates

**Hold for fixes.** The Linux Electron run finished with 8 passes and 54 failures in 62 scenarios. See the [12 UI findings and independent checks](docs/design/UI-ISSUES.md) and [original results](https://github.com/Askath/noteeditor/blob/aa33fee471a2e8cec3dab4fa04acfead76a8173b/docs/design/ELECTRON-RESULTS.md). Ten scenarios stopped at accessibility scans and twelve at the former project heading. Separately verified scrolling both ways across 36 sections, sorting after restart, reduced motion, repeat saves and File menu moves.

The production build passed with a size warning. Angular unit tests passed 83 of 86. Lint reported 15 errors and one warning. Storage and library-folder checks passed. Mac-specific verification remains outstanding. The application is unchanged since opening #51. Merging this integration branch into main could mark the six included PRs merged.

## Notebooks test update

Updated the layout, navigation and settings expectations. The [full rerun](https://github.com/Askath/noteeditor/blob/877146eb21f45a07eb62eeb12de3d77cd9490afb/docs/design/ELECTRON-RESULTS.md) finished with **38 passes and 24 failures** across the original 62 scenarios. 23 cases failed only on accessibility scans. One window restoration failure was intermittent. See the [three recurring violations and open exploratory findings](https://github.com/Askath/noteeditor/blob/877146eb21f45a07eb62eeb12de3d77cd9490afb/docs/design/UI-ISSUES.md). All 86 Angular unit tests and the storage and library-folder checks passed. The application code is unchanged.

## Accessibility and window restoration

Fixed tag button names, panel landmarks and the workspace H1. Window bounds now persist on close and are checked against the available displays on startup. The restart check passed five consecutive times and again in the full suite. The original intermittent failure could not be tied to a single cause.

All 86 unit tests, 17 storage checks, 4 main-process tests and [63 Electron scenarios](https://github.com/Askath/noteeditor/blob/268db115d64e79bf4960679efcb703c037f83b84/docs/design/ELECTRON-RESULTS.md) passed on Linux. The added command picker test covers #17. See the [updated issue log](docs/design/UI-ISSUES.md) for limitations and remaining findings.

## Formatting shortcut and lint

Added Ctrl+Shift+F (Cmd+Shift+F on macOS) for the formatting popup. Use 1–6 after opening it with the shortcut. Escape preserves the selection. The automatic popup still allows typing digits to replace selected text.

Fixed all 15 lint errors and the lifecycle warning. All 86 Angular, 17 storage, 4 main-process and [64 Electron tests](docs/design/ELECTRON-RESULTS.md) passed on Linux. No failing tests remain in this run.

## Notebooks UI review follow-up

Resolved the 11 remaining [review findings](docs/design/UI-ISSUES.md) and aligned tag dots with pills. The [Electron run](docs/design/ELECTRON-RESULTS.md) passed 71 scenarios, including seven new ones. All 86 Angular, 17 storage and 4 main-process tests passed. Lint passed. The build still warns about initial bundle size. Native macOS and physical multi-monitor checks remain pending.
