# Testing Noteeditor

Run these commands from the repository root with dependencies installed. Electron tests need a graphical session.

| Command             | Coverage                                              |
| ------------------- | ----------------------------------------------------- |
| `pnpm test:unit`    | Angular components and services                       |
| `pnpm test:storage` | SQLite storage, migrations and search                 |
| `pnpm test:main`    | Electron main-process behavior                        |
| `pnpm test:e2e`     | Production build and Playwright scenarios in Electron |
| `pnpm test:all`     | All four suites                                       |

Run `pnpm lint` separately. For a focused Electron check, build the app after source changes and run the relevant spec. For example, to check the workspace, custom CSS and save conflicts, run

```sh
pnpm build
pnpm exec playwright test e2e/notebooks/review.spec.ts --workers=1 --retries=0 --trace=retain-on-failure
```

## Adding regression tests

Use the Electron fixtures in `e2e/fixtures.ts` to isolate each test in a disposable profile. Reuse that profile across restarts within the same test. Never test library resets or failed writes on a personal library.

Keep shared controls in `e2e/pages/`. Use Playwright’s `ControlOrMeta` for standard shortcuts and the axe helper in `e2e/utils/accessibility.ts` for accessibility checks. Verify keyboard focus and the selected note as well as visible text.

## Manual checks before release

- Try keyboard navigation, selection, resizing and reduced motion in both themes at the minimum window size and on a larger desktop.
- On macOS, check window controls, Command and Option shortcuts, native file dialogs and menu actions after closing the last window.
- Move the window to another display, close the app, disconnect that display and reopen. Check that the window remains reachable.
- In a disposable profile, apply a stylesheet that hides the workspace. Use **View → Disable Custom CSS** and confirm the draft and stylesheet are still available.
