# Noteeditor

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.3.2.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
pnpm test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
pnpm test:e2e
```

This builds the application, launches Electron with Playwright, and runs an axe accessibility check. The test uses Electron's bundled Chromium; no separate browser download is required. Add future end-to-end tests in `e2e/`.

## Search performance

Run the Open Note benchmark from a desktop session. It builds once and uses temporary Electron libraries. The default run measures five queries 11 times each at 100, 1,000 and 10,000 notes. It runs separately from `pnpm test:all`.

```sh
pnpm benchmark:search
pnpm benchmark:search --notes 10000
pnpm benchmark:search --notes 50000 --runs 20
pnpm benchmark:search --notes 10000 --json > search-results.json
```

Local runs on December 25, 2026 used macOS ARM64 and Electron 45.8.2. The selective query `quar` matches “quartz”. Input-to-render includes the 75 ms debounce in the optimized runs.

| Run                  | Cold open | Rendered rows | Initial body bytes | Selective median / p95 |
| -------------------- | --------: | ------------: | -----------------: | ---------------------: |
| Before, 10,000 notes | 237.53 ms |        10,000 |         21,735,195 |       135.3 / 137.3 ms |
| After, 100 notes     |  29.10 ms |             9 |                  0 |         83.7 / 87.2 ms |
| After, 1,000 notes   |  29.32 ms |             9 |                  0 |         83.5 / 84.5 ms |
| After, 10,000 notes  |  57.68 ms |             9 |                  0 |        87.1 / 100.0 ms |

At 10,000 notes, the selective database query took 0.89 ms at the median. The tag-filtered query slowed from 65.7 to 87.0 ms including debounce. See [performance results](docs/performance.md) for all queries, memory use and timing details.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
