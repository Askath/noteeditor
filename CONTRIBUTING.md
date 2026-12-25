# Contributing

Thanks for contributing to Noteeditor. Check the existing issues and the requirements in
[`docs/spec/`](docs/spec/) before starting. The [architecture document](docs/spec/architecture.md) describes the
target design; planned features may not be implemented yet.

## Getting started

The application is macOS-first and uses Angular, Electron, and pnpm. Install Node.js and pnpm,
then install the project dependencies:

```sh
pnpm install
```

Create a branch for your change. For work that needs a plan, write it as a Markdown file in
`docs/spec/` so others can review it.

```sh
git checkout -b your-branch-name
pnpm start
```

`pnpm start` runs the Angular development server. To build the application and open it in Electron,
run `pnpm run electron`. Electron loads the built files from `dist/browser/`; the development server
is not required for this command.

## Project structure

- `src/app/` contains Angular components, routes, and configuration. Keep component templates,
  styles, and unit tests beside their TypeScript files.
- `src/styles.css` contains global styles; `public/` contains static assets.
- `electron/main/` contains app startup, window setup, native Markdown import, and IPC handlers.
- `electron/preload/index.js` exposes the renderer's Electron API.
- `electron/storage/` contains the SQLite note service and its tests.

## Checks

Add focused `*.spec.ts` tests for behavior changes. Add Playwright and axe checks for new
requirements where applicable. Test keyboard interaction and screen-reader behavior as well as
automated accessibility checks; changes must meet WCAG AA and pass axe checks.

```sh
pnpm test:unit  # Vitest unit tests, once
pnpm test:e2e   # Build and run Electron end-to-end and axe checks
pnpm test:all   # Run both suites
pnpm lint       # Run Angular ESLint
pnpm build      # Build the application
```

`pnpm test` runs the Angular test runner in its normal mode. Electron end-to-end tests need a
desktop environment and use Electron's bundled Chromium; no separate browser download is needed.
All tests must pass before code is approved. Report any existing failures in your pull request.

## Pull requests

1. Keep the change scoped and update relevant documentation.
2. Run the checks above and resolve failures related to your change.
3. Use commit messages in the form `type(scope): subject`, such as
   `feat(editor): add note title` or `fix: correct startup path`.
4. Open a pull request describing the change, linking relevant issues, and listing the checks run.
   Include screenshots for visible UI changes.

## Documentation

Use the docmd CLI (0.10.3) from the repository root. Each serve command builds its own site before starting the server.

| Site           | Source       | Build              | Serve              | Output        |
| -------------- | ------------ | ------------------ | ------------------ | ------------- |
| Public guide   | `docs/site/` | `pnpm build-docs`  | `pnpm serve-docs`  | `guide-site/` |
| Internal specs | `docs/spec/` | `pnpm build-specs` | `pnpm serve-specs` | `spec-site/`  |

Publish only `guide-site/`. The legacy `site/` directory may contain old internal pages.
